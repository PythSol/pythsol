import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  SYSVAR_CLOCK_PUBKEY,
  SYSVAR_RENT_PUBKEY,
} from "@solana/web3.js";
import {
  BUFFER_METADATA_SIZE,
  LOADER_PROGRAM_ID,
  PROGRAM_ACCOUNT_SIZE,
  PROGRAMDATA_METADATA_SIZE,
  WRITE_CHUNK,
  closeData,
  deployData,
  initializeBufferData,
  writeData,
} from "./loader.js";

const DEVNET = "https://api.devnet.solana.com";
const LOADER = new PublicKey(LOADER_PROGRAM_ID);
const MEMO = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

function ix(data, keys) {
  return new TransactionInstruction({ programId: LOADER, keys, data });
}

function writable(pubkey, signer) {
  return { pubkey, isSigner: signer, isWritable: true };
}

function readonly(pubkey, signer) {
  return { pubkey, isSigner: signer, isWritable: false };
}

async function prepare(connection, tx, extraSigners, payer) {
  tx.feePayer = payer;
  const latest = await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = latest.blockhash;
  tx.lastValidBlockHeight = latest.lastValidBlockHeight;
  if (extraSigners.length) {
    tx.partialSign(...extraSigners);
  }
  return tx;
}

async function signAll(wallet, transactions) {
  if (transactions.length > 1 && typeof wallet.signAllTransactions === "function") {
    return wallet.signAllTransactions(transactions);
  }
  const signed = [];
  for (const tx of transactions) {
    signed.push(await wallet.signTransaction(tx));
  }
  return signed;
}

async function submit(connection, signed) {
  const signature = await connection.sendRawTransaction(signed.serialize());
  await connection.confirmTransaction(
    {
      signature,
      blockhash: signed.recentBlockhash,
      lastValidBlockHeight: signed.lastValidBlockHeight,
    },
    "confirmed",
  );
  return signature;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function deployElf(elfBytes, idlText, report) {
  const provider = window.solana || (window.phantom && window.phantom.solana);
  if (!provider) {
    throw new Error("Install a Solana wallet (Phantom) and reload this page.");
  }
  const connected = provider.isConnected ? provider : await provider.connect();
  const payer = (connected && connected.publicKey) || provider.publicKey;
  if (!payer) {
    throw new Error("The wallet did not return an account.");
  }
  const wallet = provider;
  const connection = new Connection(DEVNET, "confirmed");
  const elf = Uint8Array.from(elfBytes);
  const program = Keypair.generate();
  const buffer = Keypair.generate();
  const bufferSpace = BUFFER_METADATA_SIZE + elf.length;
  const [programData] = PublicKey.findProgramAddressSync([program.publicKey.toBuffer()], LOADER);
  const bufferRent = await connection.getMinimumBalanceForRentExemption(bufferSpace);
  const programRent = await connection.getMinimumBalanceForRentExemption(PROGRAM_ACCOUNT_SIZE);
  const dataRent = await connection.getMinimumBalanceForRentExemption(
    PROGRAMDATA_METADATA_SIZE + elf.length,
  );
  const chunks = Math.ceil(elf.length / WRITE_CHUNK) || 1;
  const needed = bufferRent + programRent + dataRent + 5000 * (chunks + 2);
  const balance = await connection.getBalance(payer);
  if (balance < needed) {
    const sol = (needed / 1_000_000_000).toFixed(4);
    throw new Error(
      "This Devnet wallet needs about " +
        sol +
        " SOL. Airdrop at https://faucet.solana.com/ then deploy again.",
    );
  }
  report("Creating the program buffer…");
  const createBuffer = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: buffer.publicKey,
      lamports: bufferRent,
      space: bufferSpace,
      programId: LOADER,
    }),
    ix(initializeBufferData(), [
      writable(buffer.publicKey, false),
      readonly(payer, false),
    ]),
  );
  const created = await prepare(connection, createBuffer, [buffer], payer);
  const [signedCreate] = await signAll(wallet, [created]);
  await submit(connection, signedCreate);

  report("Writing the program (" + chunks + " transactions). Approve them once in the wallet.");
  const writeHash = await connection.getLatestBlockhash("confirmed");
  const writes = [];
  for (let offset = 0; offset < elf.length; offset += WRITE_CHUNK) {
    const chunk = elf.subarray(offset, Math.min(offset + WRITE_CHUNK, elf.length));
    const write = new Transaction().add(
      ix(writeData(offset, chunk), [writable(buffer.publicKey, false), writable(payer, true)]),
    );
    write.feePayer = payer;
    write.recentBlockhash = writeHash.blockhash;
    write.lastValidBlockHeight = writeHash.lastValidBlockHeight;
    writes.push(write);
  }
  const signedWrites = await signAll(wallet, writes);
  for (let index = 0; index < signedWrites.length; index += 1) {
    report("Sending chunk " + (index + 1) + " of " + signedWrites.length + "…");
    await submit(connection, signedWrites[index]);
  }

  report("Deploying to Devnet…");
  const idlHash = idlText ? await sha256Hex(idlText) : "";
  const deploy = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: program.publicKey,
      lamports: programRent,
      space: PROGRAM_ACCOUNT_SIZE,
      programId: LOADER,
    }),
    ix(deployData(elf.length), [
      writable(payer, true),
      writable(programData, false),
      writable(program.publicKey, true),
      writable(buffer.publicKey, false),
      readonly(SYSVAR_RENT_PUBKEY, false),
      readonly(SYSVAR_CLOCK_PUBKEY, false),
      readonly(SystemProgram.programId, false),
      writable(payer, true),
    ]),
    ix(closeData(), [
      writable(buffer.publicKey, false),
      writable(payer, false),
      writable(payer, true),
    ]),
  );
  if (idlHash) {
    deploy.add(
      new TransactionInstruction({
        programId: MEMO,
        keys: [writable(payer, true)],
        data: new TextEncoder().encode("pythsol-idl:" + idlHash),
      }),
    );
  }
  await submit(
    connection,
    (await signAll(wallet, [await prepare(connection, deploy, [program], payer)]))[0],
  );
  const programId = program.publicKey.toBase58();
  return {
    programId,
    idl: idlText || "",
    idlSha256: idlHash,
    explorer: "https://explorer.solana.com/address/" + programId + "?cluster=devnet",
  };
}

window.pythsolDeploy = deployElf;

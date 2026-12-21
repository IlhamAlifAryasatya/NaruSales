/**
 * Menyalakan PostgreSQL lokal khusus project ini (folder .pgdata, port 5433) dan menerapkan migrasi.
 * Dilewati bila DATABASE_URL menunjuk ke server lain, misalnya Neon.
 */
import "dotenv/config";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const PORT = "5433";
const USER = "narusales";
const testing = process.argv.includes("--test");
const databaseUrl = (name) => `postgresql://${USER}@localhost:${PORT}/${name}`;

if (!testing && !process.env.DATABASE_URL?.includes(`localhost:${PORT}`)) process.exit(0);

function findBinDir() {
  if (spawnSync("pg_ctl", ["--version"]).status === 0) return "";
  const roots = ["C:/Program Files/PostgreSQL", "/usr/lib/postgresql"];
  for (const root of roots.filter(existsSync)) {
    const versions = readdirSync(root).sort((a, b) => Number(b) - Number(a));
    const found = versions.map((v) => path.join(root, v, "bin")).find(existsSync);
    if (found) return found;
  }
  console.error("PostgreSQL belum terpasang. Pasang dari https://www.postgresql.org/download/ atau isi DATABASE_URL dengan database online.");
  process.exit(1);
}

const bin = findBinDir();
const tool = (name) => (bin ? path.join(bin, name) : name);
const data = path.resolve(".pgdata");

if (!existsSync(path.join(data, "PG_VERSION"))) {
  console.log("Menyiapkan database lokal...");
  execFileSync(tool("initdb"), ["-D", data, "-U", USER, "--auth=trust", "--encoding=UTF8", "--locale=C"], { stdio: "ignore" });
}
if (spawnSync(tool("pg_ctl"), ["-D", data, "status"]).status !== 0) {
  const options = `-p ${PORT} -c listen_addresses=localhost`;
  execFileSync(tool("pg_ctl"), ["-D", data, "-l", path.join(data, "server.log"), "-o", options, "-w", "start"], { stdio: "ignore" });
}

const name = testing ? "narusales_test" : new URL(process.env.DATABASE_URL).pathname.slice(1);
const connection = ["-h", "localhost", "-p", PORT, "-U", USER];
const exists = execFileSync(tool("psql"), [...connection, "-d", "postgres", "-Atc", `select 1 from pg_database where datname = '${name}'`]);
if (!exists.toString().trim()) execFileSync(tool("createdb"), [...connection, name]);

const env = { ...process.env, DATABASE_URL: databaseUrl(name), DATABASE_URL_UNPOOLED: "" };
const migrate = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { env, encoding: "utf8" });
if (migrate.status !== 0) {
  console.error(migrate.stdout, migrate.stderr);
  process.exit(1);
}
console.log(`Database lokal siap (${name}).`);

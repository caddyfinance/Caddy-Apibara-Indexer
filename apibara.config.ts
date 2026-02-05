import { defineConfig } from "apibara/config";
// https://mainnet.starknet.a5a.ch
// https://sepolia.starknet.a5a.ch
export default defineConfig({
  runtimeConfig: {
    connectionString: process.env["MONGODB_CONNECTION_STRING"] ?? "mongodb://localhost:27017/",
    starknetVault: {
      startingBlock: process.env["STARKNET_STARTING_BLOCK"] ?? 1526756,
      streamUrl: process.env["STARKNET_STREAM_URL"] ?? "https://mainnet.starknet.a5a.ch",
      dbName: process.env["MONGODB_DB_NAME"] ?? "test_starknetVault_v1",
    },
  },
});

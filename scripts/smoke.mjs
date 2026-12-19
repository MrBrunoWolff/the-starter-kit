import { withFixtures } from "./fixtures.mjs";

try {
  await withFixtures(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitCode ?? 1;
}

import { q } from '../src/lib/db';

async function main() {
  await q('select 1');
  console.log('Schema ready.');
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  }
);

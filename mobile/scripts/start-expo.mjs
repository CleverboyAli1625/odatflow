import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const isPrivateIpv4 = (address) => {
  const [first, second] = address.split('.').map(Number);
  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
};

const interfaceRank = (name) => {
  if (/^(wlan|wlp|wi-?fi)/i.test(name)) return 0;
  if (/^(en|eth|eno|enp)/i.test(name)) return 1;
  return 2;
};

const lanAddress = Object.entries(networkInterfaces())
  .filter(([name]) => !/^(lo|docker|br-|veth|virbr|tun|tap|tailscale|wg|zt)/i.test(name))
  .flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter(
        ({ family, internal, address }) =>
          (family === 'IPv4' || family === 4) &&
          !internal &&
          isPrivateIpv4(address)
      )
      .map(({ address }) => ({ address, rank: interfaceRank(name) }))
  )
  .sort((a, b) => a.rank - b.rank)[0]?.address;

const apiUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  (lanAddress ? `http://${lanAddress}:4000` : null);

if (!apiUrl) {
  console.error(
    'Wi-Fi IPv4 manzili topilmadi. EXPO_PUBLIC_API_URL ni qo‘lda belgilang.'
  );
  process.exit(1);
}

console.log(`OdatFlow API: ${apiUrl}`);
const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const expo = spawn(
  command,
  ['expo', 'start', '--lan', '--clear', ...process.argv.slice(2)],
  {
    env: { ...process.env, EXPO_PUBLIC_API_URL: apiUrl },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }
);

expo.on('error', (error) => {
  console.error('Expo ishga tushmadi:', error);
  process.exitCode = 1;
});

expo.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});

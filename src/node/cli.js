import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { build, dev, preview } from './index.js';
import { addStory } from './scaffold.js';

const HELP = `showcase <command> [directory] [options]

Commands
  dev [directory]        Start the explorer with live reload (default)
  build [directory]      Build static files you can host anywhere
  preview [directory]    Serve the built files locally
  add <component>        Create a story next to a component file

Options
  -c, --config <file>    Path to showcase.config.js
  -p, --port <number>    Port for dev and preview
      --host <host>      Host to listen on, for example 0.0.0.0
      --open             Open the browser when the server starts
      --outDir <dir>     Output folder for build and preview
      --title <title>    Story title for the add command
  -h, --help             Show this message
  -v, --version          Show the version
`;

const OPTIONS = {
  config: { type: 'string', short: 'c' },
  port: { type: 'string', short: 'p' },
  host: { type: 'string' },
  open: { type: 'boolean' },
  outDir: { type: 'string' },
  title: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
};

function packageVersion() {
  const file = new URL('../../package.json', import.meta.url);
  return JSON.parse(fs.readFileSync(file, 'utf8')).version;
}

function serverOptions(values) {
  const options = {};
  if (values.port) options.port = Number(values.port);
  if (values.host) options.host = values.host;
  if (values.open) options.open = true;
  return options;
}

const COMMANDS = {
  async dev(target, values) {
    const server = await dev({
      cwd: path.resolve(target ?? '.'),
      configFile: values.config,
      server: serverOptions(values),
    });
    server.printUrls();
  },
  async build(target, values) {
    const outDir = await build({
      cwd: path.resolve(target ?? '.'),
      configFile: values.config,
      outDir: values.outDir,
    });
    console.log(`\nShowcase built to ${outDir}`);
  },
  async preview(target, values) {
    const server = await preview({
      cwd: path.resolve(target ?? '.'),
      configFile: values.config,
      outDir: values.outDir,
      server: serverOptions(values),
    });
    server.printUrls();
  },
  async add(target, values) {
    if (!target) throw new Error('[showcase] add needs a component file path.');
    const storyFile = addStory({ component: target, title: values.title });
    console.log(`Created ${path.relative(process.cwd(), storyFile)}`);
  },
};

export async function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: OPTIONS,
    allowPositionals: true,
  });
  if (values.version) {
    console.log(packageVersion());
    return;
  }
  const [command = 'dev', target] = positionals;
  if (values.help || !COMMANDS[command]) {
    console.log(HELP);
    if (!values.help) process.exitCode = 1;
    return;
  }
  await COMMANDS[command](target, values);
}

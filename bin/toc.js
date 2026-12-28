#!/usr/bin/env node
import { start } from "../src/server.js";
import pack from "../src/toc.js";
await start(pack);

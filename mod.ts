#!/usr/bin/env -S deno run --unstable --allow-net --allow-read --allow-write --import-map=import_map.json
// Copyright 2020 justjavac(迷渡). All rights reserved. MIT license.
import { format } from "std/datetime/mod.ts";
import { join } from "std/path/mod.ts";
import { exists } from "std/fs/mod.ts";

import type { HotList, Question } from "./types.ts";
import { createArchive, createReadme, mergeQuestions } from "./utils.ts";

// www.zhihu.com 的 v3 接口已改为必须登录（匿名 401），
// 改用知乎 App 端同源接口 api.zhihu.com，同一份热门问题榜单，可匿名访问。
const response = await fetch(
  "https://api.zhihu.com/topstory/hot-lists/total?limit=100",
  {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    },
  },
);

if (!response.ok) {
  console.error(response.statusText);
  Deno.exit(-1);
}

const result: HotList = await response.json();

const questions: Question[] = result.data.map((x) => ({
  title: x.target.title,
  // target.id 是雪花 ID，超出 JS 安全整数范围、经 JSON 解析会被舍入；
  // card_id 里带的是精确的字符串 ID，用它拼链接。
  url: `https://www.zhihu.com/question/${
    x.card_id?.replace("Q_", "") ?? x.target.id
  }`,
}));

const yyyyMMdd = format(new Date(), "yyyy-MM-dd");
const fullPath = join("raw", `${yyyyMMdd}.json`);

let questionsAlreadyDownload: Question[] = [];
if (await exists(fullPath)) {
  const content = await Deno.readTextFile(fullPath);
  questionsAlreadyDownload = JSON.parse(content);
}

// 保存原始数据
const questionsAll = mergeQuestions(questions, questionsAlreadyDownload);
await Deno.writeTextFile(fullPath, JSON.stringify(questionsAll));

// 更新 README.md
const readme = await createReadme(questionsAll);
await Deno.writeTextFile("./README.md", readme);

// 更新 archives
const archiveText = createArchive(questionsAll, yyyyMMdd);
const archivePath = join("archives", `${yyyyMMdd}.md`);
await Deno.writeTextFile(archivePath, archiveText);

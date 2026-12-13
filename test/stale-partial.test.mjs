/**
 * Telling a sentence that comes again after a stall from a new one (`utils/stale-partial.ts`). Taken
 * for the same, the first is dropped, so a wrong yes loses a question or part of a scored answer and
 * a wrong no only shows a sentence twice.
 */
import { createChecker, loadMain } from './helpers.mjs';

const SAME = [
  ['how would you test', 'How would you test a payment?'],
  ['Um tell me about a time you failed', 'Tell me about a time you failed.'],
  ['We have about twenty five engineers on the team', 'We have about 25 engineers on the team'],
  [
    'how would you handle ten thousand requests a second',
    'How would you handle 10,000 requests a second?',
  ],
  ['do you use node js', 'Do you use Node.js?'],
  ['iyi bir test nasıl yazılır', 'İyi bir test nasıl yazılır?'],
  ['we had one hundred and twenty five users', 'We had 125 users then.'],
  ['一百二十五个用户', '125个用户。'],
  ['二十五人のチームでした', '25人のチームでした。'],
];

const DIFFERENT = [
  ['What is your experience with React', 'What is your experience with Docker'],
  ['I would add a cache to the database', 'I would add an index to the database.'],
  ['we used 25 servers', 'We used 30 servers.'],
  ['We need five people', 'We need 5 engineers.'],
  [
    'What is your experience with Redis in production',
    'What is your experience with S3 in production?',
  ],
  ['Our biggest problem is latency', 'Our biggest problem is 3 services calling each other.'],
  ['I would use a hash map', 'I would use 2'],
  ['We had ten outages last year', 'We had 2 outages last year.'],
  ['And then?', "And then we'll talk about the team."],
  ['And you?', 'And you used Kafka at work.'],
  ['We had no outages last year', 'We had 2 outages last year'],
  ['we had a team of frontend engineers in Berlin', 'We had 5 engineers in Berlin.'],
  ['Okay, and you?', 'Your last project used Kafka.'],
  ['Okay, and you?', 'You used Kafka.'],
  ['What is C', 'What is C#?'],
  ['Have you worked with C', 'Have you worked with C++?'],
  ['你为什么想来我们公司', '你为什么离开上一家公司？'],
];

const GROWN = [
  ['how would you use cooper netties with', 'How would you use Kubernetes with Kafka?'],
  ['what is your experience with', 'What is your experience with JS?'],
  ['你怎么看待', '你怎么看待缓存？'],
  ['how would you use this with node', 'How would you use this with Node.js?'],
  ['how would you deploy this to cooper netties', 'How would you deploy this to Kubernetes?'],
  ['what is your', 'What is your experience with Kafka?'],
  ['how would you design a rate', 'How would you design a rate limiter?'],
  ['what do you know about', 'What do you know about Kafka?'],
  ['what do you know about', 'What do you know about Go?'],
  ['we deploy this to cooper netties', 'We deploy this to Kubernetes. Why?'],
  ['당신의 프로젝트에서', '당신의 프로젝트에서 카프카를 왜 썼나요?'],
  ['tell me about c', 'Tell me about C++.'],
  ['tell me about c', 'Tell me about C#.'],
  ['how does memory work in C++', 'How does memory work in C?'],
  ['it falls over at peak', 'It falls over at peak. Why?'],
  [
    'we have one hundred twenty five thousand users on the platform',
    'We have 125,000 users on the platform. How would you scale it?',
  ],
];

const NOT_GROWN = [
  ['how would you test it', 'How would you test it, okay?'],
  ['how would you test', 'How would you test it?'],
  ['tell me about c++', 'Tell me about C++, please.'],
  ['how would you solve', 'How would you solve this?'],
  ['テストはどうします', 'テストはどうしますか？'],
];

export async function run() {
  const { check, failures } = createChecker('stale-partial');
  const { hasGrown, isSameUtterance, mayBeWithdrawn } = await loadMain('utils/stale-partial.js');

  for (const [old, next] of SAME) check(`again: ${next}`, isSameUtterance(old, next));
  for (const [old, next] of DIFFERENT) check(`new: ${next}`, !isSameUtterance(old, next));
  for (const [old, next] of GROWN) check(`more was asked: ${next}`, hasGrown(old, next));
  for (const [old, next] of NOT_GROWN) check(`only finished: ${next}`, !hasGrown(old, next));

  for (const cough of ['the', 'yeah', 'はい', '네', '그래요']) {
    check(`may be a cough: ${cough}`, mayBeWithdrawn(cough));
  }
  for (const said of [
    '자기소개 부탁드립니다',
    '왜 지원했나요',
    'Why Kafka?',
    '自己紹介をお願いします',
  ]) {
    check(`was said: ${said}`, !mayBeWithdrawn(said));
  }

  return failures;
}

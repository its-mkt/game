// @ts-nocheck -- 옮겨 온 연출 코드. 화면 요소를 직접 다룬다. 타입은 단계적으로 붙인다
/* 대표님 면담 화면. 명단·결과 화면은 src/shell/Shell.tsx 가 맡는다. */
import { gsap } from 'gsap';
import { el } from '../../common/dom';
import type { GameConfig } from '../../shell/types';
import { buildTour } from './logic';
import { shuffle } from '../../common/draw';

/* 우리 회사 대표님이 자주 하는 말. 말을 건 사람이 다섯 명 이상이면 다섯 개가 모두 한 번씩 나온다 */
const MUST_TALKS = [
  '오늘 견적 몇 건이에요?', '이번 주 AI TFT 있나요?', '팀장님 어디 갔어요?', 'PPT 다 제작됐어요?', '온코어 견적 몇 건이에요?'
];
const TALKS = [
  '주말 잘 보냈어요?', '점심 뭐 먹었어요?', '요즘 바쁘죠?', '그 견적 나갔어요?',
  '모니터가 크네요.', '자리 안 추워요?', '이건 무슨 화면이에요?', '커피 좋아해요?',
  '휴가 언제 가요?', '키보드 소리 좋네요.', '서버 잘 돌아가죠?', '오는 길 막혔죠?',
  '화분 잘 크네요.', '회의가 몇 시였죠?', '오늘 표정 좋네요.', '의자 편해요?'
];
const REACTIONS = [
  '일단 웃었습니다.', '급히 엑셀을 켰습니다.', '"네네"라고 두 번 답했습니다.', '허리를 곧게 폈습니다.',
  '메신저 창을 내렸습니다.', '물을 마시는 척합니다.', '전화 온 척합니다.', '모니터만 봅니다.'
];
const REGRETS = {
  1: ['아니다.', '아, 잠깐만요.', '음... 아니에요.'],
  2: ['어, 잠깐. 거기 서 봐요.', '아니다, 돌아가요.', '아, 아니에요. 앉아요.'],
  3: ['...아니다. 일 보세요.', '아, 이름을 착각했네.', '...그냥 얼굴 보려고요.']
};
const DOOR_TALKS = ['잠깐, 그 견적 건 말인데요...', '들어가기 전에 하나만 물어볼게요.', '요즘 일은 할 만해요?', '온코어 견적은 어떻게 됐어요?'];
const HANG_UPS = ['통화 길어지겠네. 그럼...', '바쁘구나. 다음에 해요.', '고객 전화 먼저 받아요.'];
const WAITS = ['통화 중이네.', '고객 전화예요?', '...기다릴게요.'];

/* 도트 인물: 머리 모양과 옷 색을 섞어 서로 다르게 보이게 한다 */
const HAIRS = [
  '<path d="M9 4h14v5H9zM8 6h2v7H8zM22 6h2v7h-2z"/>',
  '<path d="M9 3h14v6H9zM7 6h3v15H7zM22 6h3v15h-3z"/>',
  '<path d="M10 3h13v4H10zM9 5h6v4H9zM22 5h2v5h-2z"/>',
  '<path d="M9 4h14v5H9zM13 0h6v5h-6zM8 7h2v4H8zM22 7h2v4h-2z"/>'
];
const HAIR_COLORS = ['#2b2320', '#4b2f20', '#17181d', '#6b4426'];
const SHIRTS = ['#e4572e', '#2e86ab', '#f2b134', '#6a4c93', '#f7f7f2', '#3d7a5a', '#d76a9a'];
const svg = (height, body) => `<svg viewBox="0 0 32 ${height}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
const FACE = '<path fill="#f0c39a" d="M10 7h12v12H10zM14 19h4v2h-4z"/><path fill="#1b1b1b" d="M13 12h2v2h-2zM18 12h2v2h-2z"/>';
const person = (i) => svg(32, `${FACE}<g fill="${HAIR_COLORS[(i * 3) % 4]}">${HAIRS[i % 4]}</g><path fill="${SHIRTS[i % 7]}" d="M7 21h18v11H7z"/>`);
const CEO = svg(46, `${FACE}<path fill="#aeb5bb" d="M9 3h14v5H9zM8 6h2v6H8zM22 6h2v6h-2z"/><path fill="#8f979e" d="M12 10h4v1h-4zM17 10h4v1h-4z"/><path fill="#262b3d" d="M6 21h20v15H6z"/><path fill="#fff" d="M13 21h6v7h-6z"/><path fill="#c8281d" d="M15 21h2v8h-2z"/><path fill="#1a1e2c" d="M9 36h6v8H9zM17 36h6v8h-6z"/><path fill="#111" d="M8 44h7v2H8zM17 44h7v2h-7z"/>`);
/* 부사장님: 대표님과 헷갈리지 않게 검은 머리에 갈색 정장 */
const VP = svg(46, `${FACE}<path fill="#2b2320" d="M9 3h14v5H9zM8 5h2v6H8zM22 5h2v6h-2z"/><path fill="#7a4a2b" d="M6 21h20v15H6z"/><path fill="#fff" d="M13 21h6v7h-6z"/><path fill="#1f7a72" d="M15 21h2v8h-2z"/><path fill="#4a2c19" d="M9 36h6v8H9zM17 36h6v8h-6z"/><path fill="#111" d="M8 44h7v2H8zM17 44h7v2h-7z"/>`);

let made = 0;
const looks = new Map(); // 같은 사람은 화면이 바뀌어도 같은 모습
function makeUnit(name) {
  if (!looks.has(name)) looks.set(name, made++);
  const li = el('li', 'seat');
  const who = el('div', 'person');
  who.innerHTML = person(looks.get(name));
  const desk = el('div', 'desk');
  desk.append(el('i', 'screen-back'), el('span', 'plate', name), el('b', 'free', '커피 면제'));
  const controls = el('div', 'controls');
  controls.dataset.controls = '';
  li.append(who, desk, controls);
  return li;
}

function play(names, result, ui) {
  const { calm, unitOf, say } = ui;
  const tour = buildTour(names, result);
  const talks = shuffle([...shuffle(MUST_TALKS), ...shuffle(TALKS)].slice(0, Math.max(1, tour.visits.length)));
  const regrets = Object.fromEntries(Object.entries(REGRETS).map(([k, v]) => [k, shuffle(v)]));
  const reactions = shuffle(REACTIONS);
  const office = document.getElementById('office');
  const door = document.getElementById('door');
  office.querySelectorAll('.ceo, .bubble').forEach((node) => node.remove());
  door.classList.remove('open');
  const ceo = el('div', 'ceo');
  ceo.innerHTML = CEO;
  const vp = el('div', 'ceo');
  vp.innerHTML = VP;
  gsap.set(vp, { autoAlpha: 0 });
  const bubble = el('p', 'bubble');
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  office.append(ceo, vp, bubble);

  /* 위치는 움직이는 순간에 잰다 (창 크기가 바뀌어도 맞게) */
  const box = (node) => {
    const a = node.getBoundingClientRect();
    const o = office.getBoundingClientRect();
    return { x: a.left - o.left - office.clientLeft, y: a.top - o.top - office.clientTop, w: a.width, h: a.height };
  };
  const atDoor = () => {
    const d = box(door);
    return { x: d.x - ceo.offsetWidth - 6, y: d.y + d.h - ceo.offsetHeight + 8 };
  };
  const atSeat = (name) => {
    const s = box(unitOf(name));
    return { x: Math.min(s.x + s.w * 0.74, office.clientWidth - ceo.offsetWidth), y: s.y + s.h - ceo.offsetHeight - 4 };
  };
  const moves = [];
  const walk = (target, duration, who = ceo) => {
    bubble.hidden = true;
    moves.push(gsap.to(who, { ...target, duration, ease: 'sine.inOut' }));
    if (!calm) moves.push(gsap.fromTo(who.firstChild, { y: 0 }, { y: -5, duration: duration / 6, repeat: 5, yoyo: true, ease: 'none' }));
  };
  /* who: 말하는 사람(기본은 대표님) */
  const speak = (text, who = ceo) => {
    bubble.textContent = text;
    bubble.hidden = false;
    const c = box(who);
    /* 벽 앞처럼 머리 위가 좁으면 왼쪽 옆에 띄운다 */
    const side = c.y - bubble.offsetHeight - 12 < 4;
    bubble.classList.toggle('side', side);
    bubble.style.maxWidth = side ? `${c.x - 22}px` : '';
    if (side) {
      bubble.style.left = `${c.x - bubble.offsetWidth - 12}px`;
      bubble.style.top = `${Math.max(4, c.y + 4)}px`;
      return;
    }
    const half = bubble.offsetWidth / 2;
    const center = c.x + c.w / 2;
    const x = Math.max(6, Math.min(center - half, office.clientWidth - bubble.offsetWidth - 6));
    bubble.style.left = `${x}px`;
    bubble.style.top = `${Math.max(4, c.y - bubble.offsetHeight - 12)}px`;
    bubble.style.setProperty('--tail', `${Math.max(12, Math.min(center - x, bubble.offsetWidth - 12))}px`);
  };

  ui.count('');
  /* 외근: 사무실 왼쪽 끝으로 걸어 나간다. 복귀할 때는 거꾸로 걸어 들어온다 */
  const stepOut = (name) => {
    const who = unitOf(name).querySelector('.person');
    const b = box(who);
    const off = gsap.getProperty(who, 'x') - b.x - b.w - 8;
    unitOf(name).classList.add('walking');
    if (calm) { gsap.set(who, { x: off, autoAlpha: 0 }); unitOf(name).classList.remove('walking'); return; }
    moves.push(gsap.to(who, { x: off, duration: 1.5, ease: 'none', onComplete: () => { gsap.set(who, { autoAlpha: 0 }); unitOf(name).classList.remove('walking'); } }));
    moves.push(gsap.fromTo(who, { y: 0 }, { y: -4, duration: 0.125, repeat: 11, yoyo: true, ease: 'none' }));
  };
  const stepIn = (name) => {
    const who = unitOf(name).querySelector('.person');
    gsap.set(who, { autoAlpha: 1 });
    unitOf(name).classList.add('walking');
    if (calm) { gsap.set(who, { x: 0, y: 0 }); unitOf(name).classList.remove('walking'); return; }
    moves.push(gsap.to(who, { x: 0, duration: 1.4, ease: 'none', onComplete: () => unitOf(name).classList.remove('walking') }));
    moves.push(gsap.fromTo(who, { y: 0 }, { y: -4, duration: 0.125, repeat: 11, yoyo: true, ease: 'none', onComplete: () => gsap.set(who, { y: 0 }) }));
  };
  /* 처음에는 대표님이 없다. 문이 열리고 안에서 걸어 나온다 */
  say('조용한 오후', '210호 문은 닫혀 있습니다.');
  door.classList.remove('open');
  gsap.set(ceo, { ...atDoor(), autoAlpha: 0 });
  const tl = gsap.timeline();
  /* 외근: 정해진 때에 자리를 비운다. 대표님이 있으면 한마디 묻는다 */
  /* 외근: 먼저 큰 소리로 알리고 나서 나간다. 대표님이 있으면 한마디 묻는다 */
  const goOut = (name, at, ceoHere) => {
    tl.call(() => {
      ui.tick();
      speak(shuffle(['저 외근 다녀오겠습니다!', '외근 나갔다 오겠습니다!', '고객사 좀 다녀올게요!'])[0], unitOf(name).querySelector('.person'));
      say(`${name}, 외근 나갑니다`, shuffle(['"고객사 서버 점검 다녀오겠습니다."', '"GPU 서버 납품 갔다 오겠습니다."', '"견적 미팅 다녀오겠습니다."'])[0]);
    }, null, at);
    tl.call(() => {
      unitOf(name).querySelector('.free').textContent = '외근';
      unitOf(name).classList.add('safe');
      if (ceoHere) speak(shuffle(['어디 가요?', '벌써 나가요?', '외근이에요? 다녀와요.'])[0]);
      else bubble.hidden = true;
      stepOut(name);
    }, null, at + 1.4);
    return 3.1;
  };
  const outAt = (k) => tour.outings.filter((o) => o.when === k).map((o) => o.name);
  let open = 1.6;
  outAt(0).forEach((name, i) => { open = 1.4 + i * 3.1 + goOut(name, 1.4 + i * 3.1, false); });
  tl.call(() => { ui.tick(); ui.heart(60); door.classList.add('open'); say('210호 문이 열렸습니다', '누가 나옵니다...'); }, null, open);
  tl.call(() => {
    const spot = atDoor();
    gsap.set(ceo, { x: spot.x + ceo.offsetWidth * 0.9, y: spot.y, autoAlpha: 1 });
    walk(spot, 0.9);
    ui.hit(false);
    say('대표님이 나왔습니다', '다들 갑자기 바빠졌습니다.');
  }, null, open + 1.2);
  tl.call(() => door.classList.remove('open'), null, open + 2.5);
  let t = open + 2.9;

  /* 반차: 대표님이 나오자마자 신청서를 들고 간다. 대표님이 그 자리에서 결재한다. 승인이든 반려든 일단 자리로 돌아간다 */
  /* 사람이 많으면 한 명씩 보여 주는 속도를 올린다 */
  const pace = tour.leaves.length <= 2 ? 1 : tour.leaves.length <= 4 ? 0.75 : 0.55;
  tour.leaves.forEach(({ name, ok }) => {
    tl.call(() => {
      ui.tick();
      ui.heart(90);
      unitOf(name).classList.add('tense', 'walking', 'paper');
      move(name, 0.8, 1.1 * pace);
      say(`${name}, 서류를 들고 일어납니다`, '반차 신청서를 대표님께 내러 갑니다.');
    }, null, t);
    t += 1.5 * pace;
    tl.call(() => {
      ui.heart(112);
      speak('반차 신청서? 어디 봅시다...');
      say('대표님이 서류를 봅니다', `${name}, 숨을 참습니다.`);
    }, null, t);
    t += 1.9 * pace;
    tl.call(() => {
      unitOf(name).classList.remove('tense', 'paper');
      if (ok) {
        ui.heart(70);
        speak('결재했어요. 시간 되면 들어가요.');
        move(name, 0, 1.1 * pace);
        say('반차 승인', `${name}, 오후에 퇴근합니다. 그때까지는 자리를 지킵니다.`);
      } else {
        ui.hit(true);
        ui.heart(100);
        speak(shuffle(['이건 반려예요.', '오늘은 안 돼요.', '결재 라인이 틀렸네요.'])[0]);
        move(name, 0, 1.1 * pace);
        say('반차 반려', `${name}, 서류를 들고 자리로 돌아갑니다.`);
      }
    }, null, t);
    t += 2 * pace;
    tl.call(() => unitOf(name).classList.remove('walking'), null, t);
  });

  /* 모두에게 한마디씩 */
  const beat = names.length <= 6 ? 2.7 : names.length <= 10 ? 2.1 : 1.7;
  tour.visits.forEach((name, i) => {
    const go = beat * 0.32;
    tl.call(() => {
      walk(atSeat(name), go);
      unitOf(name).classList.add('tense');
    }, null, t);
    tl.call(() => {
      ui.tick();
      ui.heart(Math.round(66 + (i / names.length) * 30));
      speak(talks[i % talks.length]);
      say('대표님 순회 중', `${name}, ${reactions[i % reactions.length]}`);
    }, null, t + go);
    tl.call(() => unitOf(name).classList.remove('tense'), null, t + beat);
    t += beat;
    outAt(i + 1).forEach((who) => { t += goOut(who, t, true); });
    vpAt('tour', i + 1);
  });

  /* 돌아가는 척하다가 멈춘다 */
  tl.call(() => {
    ui.heart(62);
    walk(atDoor(), 1.2);
    const taken = tour.vp?.when === 'tour' && !tour.visits.includes(tour.vp.name) ? 1 : 0;
    const missed = names.length - tour.outings.length - tour.visits.length - taken;
    say('대표님이 돌아갑니다', missed ? `${missed}명은 말을 못 들었습니다. 다행일까요?` : '끝난 걸까요?');
  }, null, t);
  t += 2.3;

  /* 반차 퇴근: 승인된 사람이 이제야 나간다. 25% 확률로 대표님에게 붙잡힌다 */
  tour.leaves.filter((l) => l.ok).forEach(({ name, caught }) => {
    tl.call(() => {
      ui.tick();
      ui.heart(92);
      unitOf(name).classList.add('tense');
      speak('그럼 저 먼저 들어가 보겠습니다!', person(name));
      say(`${name}, 반차 시간입니다`, '가방을 챙겨 일어납니다.');
    }, null, t);
    t += 1.9;
    if (caught) {
      tl.call(() => { ui.hit(true); ui.heart(118); speak('어, 잠깐만요.'); say('대표님이 붙잡았습니다', `${name}, 그 자리에 멈췄습니다.`); }, null, t);
      t += 1.6;
      tl.call(() => { speak('저 반차인데...', person(name)); say(null, `${name}: "저 반차인데..."`); }, null, t);
      t += 1.7;
      tl.call(() => { ui.heart(126); speak('잠깐이면 돼.'); say('반차가 미뤄졌습니다', `${name}, 가방을 다시 내려놓습니다.`); }, null, t);
      t += 2;
      return;
    }
    tl.call(() => {
      ui.heart(72);
      speak('네, 들어가 봐요.');
      unitOf(name).classList.remove('tense');
      unitOf(name).querySelector('.free').textContent = '반차 퇴근';
      unitOf(name).classList.add('safe');
      stepOut(name);
      say('반차 퇴근', `${name}, 사무실을 나갑니다. 면담에서 빠졌습니다.`);
    }, null, t);
    t += 2.2;
  });

  /* 외근 복귀: 하필 면담 직전에 돌아온다 */
  tour.outings.filter((o) => o.back).forEach(({ name }) => {
    tl.call(() => {
      ui.hit(true);
      ui.heart(96);
      unitOf(name).classList.remove('safe');
      unitOf(name).classList.add('tense');
      stepIn(name);
      speak('어, 마침 잘 왔네요.');
      say(`${name}, 외근에서 복귀했습니다`, shuffle(['"고객사가 미팅을 취소했어요."', '"서버가 알아서 살아났대요."', '"노트북을 두고 가서요..."'])[0]);
    }, null, t);
    t += 2.2;
  });
  tl.call(() => {
    document.body.dataset.phase = 'final';
    ui.hit(false);
    ui.heart(104);
    speak('아, 맞다.');
    say('대표님이 멈췄습니다', '아무도 눈을 마주치지 않습니다.');
    names.forEach((name) => unitOf(name).classList.add('tense'));
  }, null, t);
  t += 2;
  tl.call(() => {
    speak('그럼...');
    say(result.payers.length > 1 ? `면담은 ${result.payers.length}명` : '면담은 한 명', '대표님이 사무실을 둘러봅니다.');
  }, null, t);
  t += 1.9;

  /* 정한 때가 되면 부사장님이 들어와 한 명을 데려간다 */
  function vpAt(when, at, round) {
    if (tour.vp?.when !== when || tour.vp.at !== at || tour.vp.round !== round) return;
    const { name } = tour.vp;
    /* 순회 중에는 대표님이 자리 오른쪽에 서 있으므로 왼쪽에 선다 */
    const beside = () => (when === 'tour' ? { ...atSeat(name), x: Math.max(0, box(unitOf(name)).x - 4) } : atSeat(name));
    const outside = () => ({ x: -vp.offsetWidth - 8, y: atSeat(name).y });
    tl.call(() => {
      ui.hit(true);
      ui.heart(96);
      const first = atSeat(names[0]);
      gsap.set(vp, { x: -vp.offsetWidth - 8, y: first.y, autoAlpha: 1 });
      walk({ x: 6, y: first.y }, 0.8, vp);
      say('부사장님이 들어왔습니다', '대표님이 말을 멈췄습니다.');
    }, null, t);
    t += 1.2;
    tl.call(() => { speak('잠깐만요. 한 명만 데려갈게요.', vp); say(null, '부사장님이 사무실을 둘러봅니다.'); }, null, t);
    t += 2;
    tl.call(() => { ui.heart(120); unitOf(name).classList.add('tense'); walk(beside(), 1.2, vp); say('부사장님이 걸어옵니다', '누구를 데려갈까요?'); }, null, t);
    t += 1.4;
    tl.call(() => { ui.tick(); speak(`${name} 님, 저 좀 도와줘요.`, vp); say(`부사장님이 ${name} 호출`, '대표님 눈치를 봅니다.'); }, null, t);
    t += 1.9;
    tl.call(() => {
      ui.hit(false);
      ui.heart(76);
      speak('어... 그래요. 데려가요.');
      unitOf(name).classList.remove('tense');
      unitOf(name).querySelector('.free').textContent = '부사장 호출';
      unitOf(name).classList.add('safe');
      stepOut(name);
      moves.push(gsap.to(vp, { ...outside(), duration: 1.7, ease: 'none', onComplete: () => gsap.set(vp, { autoAlpha: 0 }) }));
      say('부사장님 호출', `${name}, 부사장님을 따라나섭니다. 면담에서 빠졌습니다.`);
    }, null, t);
    t += 2.4;
    tl.call(() => {
      ui.heart(when === 'tour' ? 84 : 108);
      if (when === 'tour') { speak('어디까지 했더라...'); say('부사장님이 떠났습니다', '대표님은 아직 안 갔습니다.'); return; }
      speak('그럼 남은 사람 중에...');
      say('다시 고릅니다', '대표님이 남은 자리를 둘러봅니다.');
    }, null, t);
    t += 1.9;
  }
  vpAt('before');

  /* 부른 사람의 이동. part 0 은 자리, 1 은 문 앞 */
  const person = (name) => unitOf(name).querySelector('.person');
  const move = (name, part, duration) => {
    const who = person(name);
    const from = box(who);
    const d = box(door);
    const x = part * (d.x + d.w / 2 - (from.x - gsap.getProperty(who, 'x')) - from.w / 2);
    const y = part * (d.y + d.h - (from.y - gsap.getProperty(who, 'y')) - from.h + 14);
    moves.push(gsap.to(who, { x, y, duration, ease: 'sine.inOut', overwrite: true }));
  };
  const inside = (name, on) => {
    gsap.set([ceo, person(name)], { autoAlpha: on ? 0 : 1 });
    door.classList.toggle('open', !on);
  };

  let turn = 0;
  tour.rounds.forEach((chain, round) => {
    if (round) {
      tl.call(() => {
        inside(tour.rounds[round - 1].at(-1).name, false);
        gsap.set(person(tour.rounds[round - 1].at(-1).name), { autoAlpha: 0 });
        gsap.set(ceo, atDoor());
        ui.heart(110);
        speak('한 명 더.');
        say('대표님이 다시 나왔습니다', '아직 안 끝났습니다.');
      }, null, t);
      t += 2;
    }
    chain.forEach(({ name, stage, phone, door: atDoorEvent }, k) => {
      const n = turn++;
      const rate = Math.min(150, 112 + n * 10);
      /* 마음을 바꾼다. 그 전까지는 진짜와 똑같이 보인다 */
      const regret = (line) => {
        tl.call(() => {
          ui.hit(false);
          ui.heart(92);
          speak(line || regrets[stage][n % 3]);
          say(`${name}, 돌아갑니다`, '살았습니다. 아직은요.');
          unitOf(name).classList.remove('called', 'tense', 'onphone');
          move(name, 0, 0.9);
        }, null, t);
        t += 1.5;
        tl.call(() => {
          unitOf(name).classList.remove('walking');
          speak(shuffle(['그러면...', '누구였더라...', '그럼 말고...'])[0]);
        }, null, t);
        t += 1.3;
        vpAt('call', k, round);
      };

      tl.call(() => {
        ui.tick();
        ui.heart(rate);
        door.classList.add('open');
        names.forEach((x) => unitOf(x).classList.toggle('called', x === name || unitOf(x).classList.contains('gone')));
        unitOf(name).classList.add('walking');
        speak(`${name} 님, 잠깐 면담 좀 할까요?`);
        say(k ? `이번에는 ${name}` : `${name}, 불렸습니다`, '자리에서 일어납니다.');
      }, null, t);
      t += 1.7;
      /* 고객 전화: 대표님이 부르지 못하고 기다린다. 끊기면 이어서 가고, 길어지면 포기한다 */
      if (phone) {
        tl.call(() => {
          ui.ring();
          ui.heart(0);
          unitOf(name).classList.add('onphone');
          say(`${name}의 전화가 울립니다`, '따르릉. 대표님이 멈췄습니다.');
        }, null, t);
        t += 1.6;
        tl.call(() => {
          ui.heart(72);
          speak('...');
          say(null, `${name}: "네, 아이티스정보통신입니다. 네, 고객님."`);
        }, null, t);
        t += 1.9;
        tl.call(() => {
          ui.heart(88);
          speak(shuffle(WAITS)[0]);
          say('대표님이 기다립니다', `${name}, 통화를 끊지 못합니다.`);
        }, null, t);
        t += 1.9;
        if (stage === 1) { regret(shuffle(HANG_UPS)[0]); return; }
        tl.call(() => {
          unitOf(name).classList.remove('onphone');
          ui.hit(false);
          ui.heart(rate);
          speak('끝났어요? 들어와요.');
          say('통화가 끝났습니다', `${name}, 다시 일어납니다.`);
        }, null, t);
        t += 1.5;
      }
      if (stage === 1) { regret(); return; }
      tl.call(() => { move(name, 0.5, 0.9); say(null, '대표실로 걸어갑니다.'); }, null, t);
      t += 1.2;
      if (stage === 2) { regret(); return; }
      tl.call(() => { move(name, 1, 0.8); ui.heart(rate + 14); say('문 앞입니다', `${name}, 아직 들어가지는 않았습니다.`); }, null, t);
      t += 1.1;
      tl.call(() => { ui.heart(0); speak('...'); }, null, t);
      t += 1.2;
      /* 문 앞에서 생기는 일. 진짜든 가짜든 같은 확률이라 힌트가 되지 않는다 */
      if (atDoorEvent === 1) {
        tl.call(() => { ui.heart(rate); speak(shuffle(DOOR_TALKS)[0]); say('문 앞에서 대화 중', `${name}, 아직 문 밖입니다.`); }, null, t);
        t += 2.2;
        tl.call(() => { ui.heart(rate + 10); speak('음...'); say(null, '대표님이 문고리를 잡았다 놓습니다.'); }, null, t);
        t += 1.5;
      }
      if (stage === 3) { regret(); return; }
      tl.call(() => {
        bubble.hidden = true;
        inside(name, true);
        ui.hit(true);
        ui.heart(0);
        say('문이 닫혔습니다', `${name}, 210호에 들어갔습니다.`);
      }, null, t);
      t += 2;
      tl.call(() => {
        ui.heart(0);
        ui.hit(true);
        unitOf(name).classList.remove('tense');
        unitOf(name).classList.add('gone');
        say('면담 확정', `${name}, 나오지 않습니다.`);
        if (round < tour.rounds.length - 1) return;
        result.safe.forEach((x) => {
          unitOf(x).classList.remove('tense');
          unitOf(x).classList.add('safe');
        });
      }, null, t);
      t += 2.2;
    });
  });
  tl.call(ui.done, null, t);
  return { kill: () => { tl.kill(); moves.forEach((m) => m.kill()); } };
}

const config: Omit<GameConfig, 'Room'> = {
  id: 'ceo-talk',
  title: '대표님 면담',
  lead: '대표님이 자리를 돌며 몇 명에게 말을 겁니다. 말을 안 걸었다고 안심할 수는 없습니다. 마지막에 면담으로 불려 간 사람이 오늘 커피를 삽니다.',
  startLabel: '대표님 출근',
  emptyHint: '이름을 추가하면 자리에 앉습니다',
  crash: { face: '똑똑', main: '면담 주제는 커피였습니다.', cause: '면담 결과: 오늘 커피 담당으로 선정', who: '면담자:' },
  makeUnit,
  play
};

export default config;

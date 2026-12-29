// ストーリー台本・会話再生・記憶アーカイブマネージャー

export const STORY_SCENES = {
  prologue: {
    chapterSub: 'PROLOGUE',
    chapterTitle: '忘却の海と目覚めの浅瀬',
    logTitle: '序章：忘却の海と目覚めの浅瀬',
    logSummary: 'ルミナ・アクアの記憶を司る3つの「碧の水晶」が砕け散り、守護神リヴァイアサンが哀しみから暴走してしまった。長老ルミナスに託され、記憶を取り戻す旅が始まる。',
    lines: [
      { speaker: '語り部', portrait: '🌊', text: 'かつて、光と歌に満ちていた幻想のアクアリウムの海――「ルミナ・アクア」。\nしかしある満月の夜、海の記憶を映す「碧の水晶」が三つに砕け散った。' },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '……おお、目を覚ましたか、若きウーパーよ。\n静かな浅瀬にも、暗い潮流が押し寄せ始めておる。' },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '海を守っていた古の守護神「リヴァイアサン」が、水晶と共に大切な記憶を失い……\n孤独と哀しみのあまり、南西の深淵で暴走してしまったのじゃ。' },
      {
        speaker: '長老ルミナス',
        portrait: '🧙‍♂️',
        text: 'リヴァイアサンを倒すのではなく、「記憶の光」を届けて目を覚まさせてやりたい。\n北東・北西・南東に散らばった3つの「碧の水晶」を、お前に託してもよいかの？',
        choices: [
          {
            label: '「まかせて！ 3つの水晶を集めてくるよ！」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '頼もしい言葉じゃ！ 各地には海の仲間たちも待っておる。まずは北東の「サンゴの庭園」を訪ねてみるとよい。' }
          },
          {
            label: '「リヴァイアサン、きっと寂しいんだね……助けに行こう」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '……優しい心を持っておるのう。その優しさこそが、きっと深淵の闇を照らす光になるじゃろう。' }
          }
        ]
      },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '疲れたら中央の「癒やしの泉」へ戻っておいで。わしに話しかければ、集めた真珠で力を授けることもできるぞ。さあ、冒険の旅へ！' }
    ]
  },

  npc_mio: {
    chapterSub: 'CHAPTER 1',
    chapterTitle: 'サンゴの庭園と歌う少女',
    logTitle: '第1章：サンゴの歌姫・ミオ',
    logSummary: 'サンゴの庭園で歌姫ウーパーのミオと出会った。暴走の波動に怯えた海の生き物たちを案じつつ、ミオは優しい歌声で主人公を癒やしてくれた。',
    lines: [
      { speaker: '歌姫ミオ', portrait: '🌸', text: 'あ、こんにちは！ こんなところまで泳いでくるなんて珍しいね。\nわたしはミオ。サンゴの庭園で、海の生き物たちのために歌っているの。' },
      { speaker: '歌姫ミオ', portrait: '🌸', text: '昔はね、わたしが歌うとリヴァイアサン様も遠くから優しい光で応えてくれたんだよ。\nでも今は、クラゲさんたちも深淵のうなり声に怯えて暴れちゃって……。' },
      { speaker: '歌姫ミオ', portrait: '🌸', text: 'あなたが「碧の水晶」を探しているの？ それなら、この庭園の奥に強く光る結晶があるはず！\n出発の前に、わたしの歌を聴いていって。きっと元気が出るよ♪' }
    ]
  },

  npc_nox: {
    chapterSub: 'CHAPTER 2',
    chapterTitle: '沈没遺跡の古びた約束',
    logTitle: '第2章：遺跡の記録官・ノクス',
    logSummary: '古代の沈没遺跡で博識な黒ウーパーのノクスから、かつてリヴァイアサンが濁流から海を救った「古びた約束」の真実を聞いた。',
    lines: [
      { speaker: '記録官ノクス', portrait: '📜', text: 'ほう……こんな古い遺跡に旅人が来るとはな。\n俺はノクス。この沈没遺跡の石碑を読み解いている記録官だ。' },
      { speaker: '記録官ノクス', portrait: '📜', text: '石碑にはこう刻まれている――「大いなる濁流が海を呑もうとした日、リヴァイアサンは自らの光を三つの水晶に預け、独りで闇を封じた」と。' },
      { speaker: '記録官ノクス', portrait: '📜', text: 'あいつは怪物なんかじゃない。俺たちの海を守るために、一番暗い場所へ沈んでいった英雄なんだ。\n……これを持っていけ。遺跡で見つけた真珠だ。きっと旅の役に立つ。' }
    ]
  },

  npc_sora: {
    chapterSub: 'CHAPTER 3',
    chapterTitle: 'クリスタル洞窟の星見',
    logTitle: '第3章：星見のウーパー・ソラ',
    logSummary: '光るクリスタル洞窟で星見のソラと出会った。水晶が奏でる微かな共鳴から、リヴァイアサンが助けを求めていることを知った。',
    lines: [
      { speaker: '星見ソラ', portrait: '⭐', text: 'しーっ……耳を澄ませてみて。洞窟のクリスタルが、まるで泣いているみたいに響いているでしょう？' },
      { speaker: '星見ソラ', portrait: '⭐', text: 'ぼくはソラ。光の揺らぎから海の声を聴いているんだ。\n深淵の奥から聞こえるのは、怒りじゃなくて「誰か、ぼくを思い出して」っていう小さな声だよ。' },
      { speaker: '星見ソラ', portrait: '⭐', text: 'この洞窟の奥にある水晶を手に入れれば、きっと想いが届くはず。\nぼくの「星屑のお守り」をあげるね。気をつけて行ってきて！' }
    ]
  },

  crystal_0: {
    memory: true,
    logTitle: '記憶の欠片①：サンゴの水晶',
    logSummary: '【回想】小さなウーパーたちが迷わないよう、ランタンの優しい光でサンゴ礁を照らしていたリヴァイアサンの温かい記憶。',
    lines: [
      { speaker: '碧の記憶', portrait: '💎', text: '――サンゴの水晶に触れた瞬間、温かな光の記憶が流れ込んできた。' },
      { speaker: '記憶の中の声', portrait: '🫧', text: '『こわくないよ、小さなウーパーたち。ぼくのランタンの光についておいで。』' },
      { speaker: '記憶の中の声', portrait: '🫧', text: '『このサンゴの海が、いつまでもみんなの笑顔で満ちていますように――』' }
    ]
  },

  crystal_1: {
    memory: true,
    logTitle: '記憶の欠片②：遺跡の水晶',
    logSummary: '【回想】暗い濁流から海を守るため、大切な記憶を水晶に託して深淵へ降りていった決意の記憶。',
    lines: [
      { speaker: '碧の記憶', portrait: '💎', text: '――遺跡の水晶が静かに共鳴し、古の約束の情景が浮かび上がる。' },
      { speaker: '記憶の中の声', portrait: '🫧', text: '『濁流を封じるには、ぼくが深淵の底で眠り続けるしかない……。\nもし闇の中で自分を見失ってしまったら――そのときは、この光でぼくを呼んでおくれ。』' }
    ]
  },

  crystal_2: {
    memory: true,
    logTitle: '記憶の欠片③：洞窟の水晶',
    logSummary: '【回想】長い歳月の果てに記憶を失い、それでも誰かが呼びかけてくれる日を待ち続けていた切ない記憶。',
    lines: [
      { speaker: '碧の記憶', portrait: '💎', text: '――洞窟の水晶から、透明なしずくのような記憶が溢れ出した。' },
      { speaker: '記憶の中の声', portrait: '🫧', text: '『暗い……冷たい……ぼくは、誰を守るためにここにいるんだっけ……？\n……だれか……もう一度、あの温かい海を見せて……』' }
    ]
  },

  seal_broken: {
    chapterSub: 'FINAL CHAPTER',
    chapterTitle: '深淵の祭壇、光の再会',
    logTitle: '最終章：封印の解除',
    logSummary: '3つの碧の水晶が共鳴し、南西「深淵の祭壇」を覆っていた赤い封印が解かれた。いよいよリヴァイアサンを救う最後の決戦へ！',
    lines: [
      { speaker: '碧の水晶', portrait: '✨', text: '3つの水晶がひとつに響き合い、まばゆい碧の光が海全体を包み込んだ！' },
      { speaker: '長老ルミナス（心の声）', portrait: '🧙‍♂️', text: '『おお……ついに3つの記憶が揃ったのじゃな！ 南西「深淵の祭壇」の封印が解かれたぞ！』' },
      { speaker: '長老ルミナス（心の声）', portrait: '🧙‍♂️', text: '『今のリヴァイアサンは闇に呑まれておる。まずはその暴走を止め、記憶の光を届けてやるのじゃ！ 準備ができたら南西へ向かうのだ！』' }
    ]
  },

  boss_intro: {
    logTitle: '深淵の対峙：ランタン・リヴァイアサン',
    logSummary: '深淵の祭壇で暴走するランタン・リヴァイアサンと対峙した。その瞳の奥には、まだ微かな光が残っていた。',
    lines: [
      { speaker: 'ランタン・リヴァイアサン', portrait: '🐉', text: '『……グルルル……誰ダ……暗イ、暗イヨ……！\nコノ海ハ、ボクガ守ラナキャ……デモ、何ヲ守ルンダッケ……！』' },
      { speaker: '語り部', portrait: '🌊', text: '哀しみに包まれた巨大な守護神が、赤い光を放ちながら迫ってくる！\n――3つの水晶の光を届けるため、リヴァイアサンの暴走を鎮めよう！' }
    ]
  },

  boss_outro: {
    memory: true,
    chapterSub: 'EPILOGUE',
    chapterTitle: '碧の海に還る光',
    logTitle: 'エピローグ：碧の海に還る光',
    logSummary: '激しい戦いの末、3つの碧の水晶がリヴァイアサンに記憶の光を届けた。守護神は安らかな心を取り戻し、ルミナ・アクアに再び穏やかな光が満ちた。',
    lines: [
      { speaker: '語り部', portrait: '✨', text: '暴走が静まった瞬間、主人公の胸から3つの「碧の水晶」が舞い上がり、リヴァイアサンを優しく包み込んだ。' },
      { speaker: 'ランタン・リヴァイアサン', portrait: '🌟', text: '『……ああ……思い出したよ。\nサンゴの歌も、古い約束も……みんなが笑う、温かいこの海を……！』' },
      {
        speaker: 'ランタン・リヴァイアサン',
        portrait: '🌟',
        text: '『小さなウーパーよ……長い眠りから、ぼくを呼び戻してくれてありがとう。\n最後に、ひとつだけ教えてくれるかい？』',
        choices: [
          {
            label: '「もうひとりじゃないよ。これからはみんなで海を守ろう！」',
            reply: { speaker: 'ランタン・リヴァイアサン', portrait: '🌟', text: '『……ふふ、そうだね。これからは、きみたちと一緒にこの美しい海を見守っていこう。』' }
          },
          {
            label: '「またミオの歌を聴きに、浅瀬にも遊びに来てね！」',
            reply: { speaker: 'ランタン・リヴァイアサン', portrait: '🌟', text: '『ああ、約束だ。あの優しい歌を聴きながら、みんなでゆっくり泳ごうね。』' }
          }
        ]
      },
      { speaker: '語り部', portrait: '🌊', text: 'こうして「ルミナ・アクア」に再び柔らかな光と笑顔が戻った。\n小さなウーパーと海の仲間たちの物語は、穏やかな潮流とともにこれからも続いていく――。' }
    ]
  }
};

export class StoryManager {
  constructor(sound, onStateChange) {
    this.sound = sound;
    this.onStateChange = onStateChange;

    this.overlay = document.getElementById('story-box');
    this.backdrop = document.getElementById('story-backdrop');
    this.dialog = document.getElementById('story-dialog');
    this.portraitEl = document.getElementById('story-portrait');
    this.speakerEl = document.getElementById('story-speaker');
    this.tagEl = document.getElementById('story-tag');
    this.textEl = document.getElementById('story-text');
    this.choicesEl = document.getElementById('story-choices');
    this.nextHintEl = document.getElementById('story-next-hint');
    this.skipBtn = document.getElementById('btn-story-skip');

    this.chapterBanner = document.getElementById('chapter-banner');
    this.chapterSubEl = document.getElementById('chapter-banner-sub');
    this.chapterTitleEl = document.getElementById('chapter-banner-title');
    this.logListEl = document.getElementById('story-log-list');

    this.active = false;
    this.queue = [];
    this.lineIdx = 0;
    this.currentScene = null;
    this.onComplete = null;

    this.fullText = '';
    this.charIdx = 0;
    this.typing = false;
    this.typeTimer = 0;
    this.waitingChoice = false;
    this.logs = [];
    this.seenScenes = new Set();

    this._bindEvents();
  }

  _bindEvents() {
    const advance = (e) => {
      if (!this.active || this.waitingChoice) return;
      if (e && e.target === this.skipBtn) return;
      this.advance();
    };
    this.dialog.addEventListener('click', advance);
    this.backdrop.addEventListener('click', advance);
    this.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.finish();
    });
  }

  showChapterBanner(sub, title) {
    if (!sub || !title) return;
    this.chapterSubEl.textContent = sub;
    this.chapterTitleEl.textContent = title;
    this.chapterBanner.classList.remove('hidden');
    // アニメーション再トリガー
    this.chapterBanner.style.animation = 'none';
    void this.chapterBanner.offsetWidth;
    this.chapterBanner.style.animation = '';
    clearTimeout(this._bannerTimeout);
    this._bannerTimeout = setTimeout(() => {
      this.chapterBanner.classList.add('hidden');
    }, 3450);
  }

  recordLog(title, summary) {
    if (!title || this.logs.some((l) => l.title === title)) return;
    this.logs.push({ title, summary });
    this._renderLog();
  }

  _renderLog() {
    if (this.logs.length === 0) {
      this.logListEl.innerHTML = '<p class="log-empty">まだ記録された記憶はありません。</p>';
      return;
    }
    this.logListEl.innerHTML = this.logs
      .map(
        (l) => `
        <div class="log-entry">
          <div class="log-entry-title">${l.title}</div>
          <div class="log-entry-body">${l.summary}</div>
        </div>`
      )
      .join('');
  }

  play(sceneKey, onComplete = null) {
    const scene = STORY_SCENES[sceneKey];
    if (!scene) {
      if (onComplete) onComplete();
      return;
    }

    this.seenScenes.add(sceneKey);
    this.currentScene = scene;
    this.queue = scene.lines.map((l) => ({ ...l }));
    this.lineIdx = 0;
    this.onComplete = onComplete;
    this.active = true;
    this.waitingChoice = false;

    if (scene.chapterSub && scene.chapterTitle) {
      this.showChapterBanner(scene.chapterSub, scene.chapterTitle);
    }
    if (scene.logTitle) {
      this.recordLog(scene.logTitle, scene.logSummary);
    }

    this.overlay.classList.toggle('memory-mode', !!scene.memory);
    this.tagEl.classList.toggle('hidden', !scene.memory);
    this.overlay.classList.remove('hidden');

    if (this.onStateChange) this.onStateChange(true);
    this._showLine();
  }

  _showLine() {
    if (this.lineIdx >= this.queue.length) {
      this.finish();
      return;
    }
    const line = this.queue[this.lineIdx];
    this.portraitEl.textContent = line.portrait || '🫧';
    this.speakerEl.textContent = line.speaker || '';
    this.fullText = line.text || '';
    this.charIdx = 0;
    this.typing = true;
    this.typeTimer = 0;
    this.waitingChoice = false;
    this.textEl.textContent = '';
    this.choicesEl.innerHTML = '';
    this.choicesEl.classList.add('hidden');
    this.nextHintEl.classList.remove('hidden');
  }

  _finishTypingCurrentLine() {
    this.typing = false;
    this.textEl.textContent = this.fullText;
    const line = this.queue[this.lineIdx];
    if (line && line.choices && line.choices.length > 0) {
      this.waitingChoice = true;
      this.nextHintEl.classList.add('hidden');
      this.choicesEl.innerHTML = '';
      line.choices.forEach((ch) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'story-choice-btn';
        btn.textContent = ch.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.sound.playPickup();
          if (ch.reply) {
            this.queue.splice(this.lineIdx + 1, 0, ch.reply);
          }
          this.waitingChoice = false;
          this.lineIdx += 1;
          this._showLine();
        });
        this.choicesEl.appendChild(btn);
      });
      this.choicesEl.classList.remove('hidden');
    }
  }

  advance() {
    if (!this.active || this.waitingChoice) return;
    if (this.typing) {
      this._finishTypingCurrentLine();
      return;
    }
    this.sound.playPickup();
    this.lineIdx += 1;
    this._showLine();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.typing = false;
    this.waitingChoice = false;
    this.overlay.classList.add('hidden');
    if (this.onStateChange) this.onStateChange(false);
    const cb = this.onComplete;
    this.onComplete = null;
    if (cb) cb();
  }

  update(dt) {
    if (!this.active || !this.typing) return;
    this.typeTimer += dt;
    const charsPerSec = 42;
    const targetChars = Math.floor(this.typeTimer * charsPerSec);
    if (targetChars > this.charIdx) {
      this.charIdx = Math.min(this.fullText.length, targetChars);
      this.textEl.textContent = this.fullText.slice(0, this.charIdx);
      if (this.charIdx >= this.fullText.length) {
        this._finishTypingCurrentLine();
      }
    }
  }
}

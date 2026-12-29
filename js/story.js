// ウーパールーパーの環境問題解決ストーリー台本・会話再生・学習ログマネージャー

export const STORY_SCENES = {
  prologue: {
    chapterSub: 'PROLOGUE',
    chapterTitle: '絶滅の危機に瀕したふるさと・ソチミルコ湖',
    logTitle: '序章：ソチミルコ湖の異変',
    logSummary: '野生のウーパールーパーが暮らす唯一のふるさと「ソチミルコ湖」が、水質汚染・外来種・水温上昇の3つの危機にさらされている。長老ルミナスから「浄化バブル」の力を託され、3つの再生の水晶を取り戻す旅が始まる。\n🌍 豆知識：野生のウーパールーパーはメキシコシティのソチミルコ湖にしか生息しておらず、絶滅危惧IA類（最も絶滅の危機が高い段階）に指定されています。',
    lines: [
      { speaker: '語り部', portrait: '🌎', text: 'メキシコの高原に広がる、ウーパールーパーたちのたった一つのふるさと――「ソチミルコ湖」。\nかつてここは、冷たい湧き水と豊かな水草に包まれた楽園だった。' },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '……おお、起きてくれたか、若きウーパーよ。\nわしらの棲みかが今、かつてない危機にさらされておるのじゃ。' },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '流れ込むプラスチックごみと濁った排水、増えすぎた外来種、そして都市化による水温上昇……。\nそれらが集まり、南西の運河の奥で巨大な汚染の渦「ヘドロ・リヴァイアサン」を生み出してしまったのじゃ。' },
      {
        speaker: '長老ルミナス',
        portrait: '🧙‍♂️',
        text: '湖を元に戻すには、3つのエリアに眠る「自然再生の水晶（浄化・共生・湧き水）」を取り戻すしかない。\nお前の「浄化バブル」の力で、みんなと湖を救ってくれるかの？',
        choices: [
          {
            label: '「うん！ みんなのふるさとを絶対に取り戻すよ！」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: 'ありがとう！ まずは北東の「チナンパの水草運河」へ向かい、水草守のミオと会っておいで。' }
          },
          {
            label: '「どうしてこんなに汚れちゃったの？ 原因を確かめに行こう」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: 'よい心がけじゃ。各地の仲間たちに話を聞けば、環境を守るヒントがきっと見つかるじゃろう。' }
          }
        ]
      },
      { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '苦しくなったら中央の「はじまりの湧き水（保護区）」へ戻っておいで。わしに話しかければ、集めた真珠で浄化の力を強めることもできるぞ！' }
    ]
  },

  npc_mio: {
    chapterSub: 'CHAPTER 1',
    chapterTitle: 'チナンパ運河とプラスチック汚染',
    logTitle: '第1章：水草守ミオとチナンパの知恵',
    logSummary: '水草運河で出会ったミオから、プラスチックごみや汚れた排水がエラ呼吸のウーパーを苦しめていること、そして伝統農法「チナンパ」の水草が水をきれいにする力を持つことを学んだ。\n🌍 豆知識：チナンパは湖に水草と泥で島を作るアステカ時代からの伝統農法で、植物の根が水を自然にろ過する働きがあります。',
    lines: [
      { speaker: '水草守ミオ', portrait: '🌿', text: 'あ、来てくれたんだね！ わたしはミオ。ここでウーパーの赤ちゃんが卵を産む水草を育てているの。' },
      { speaker: '水草守ミオ', portrait: '🌿', text: 'でも最近、流れてきたビニールやマイクロプラスチックが「プラゴミ・クラゲ」になって運河を漂っているんだ……。\nわたしたちはフサフサの外鰓（えら）で呼吸するから、水が汚れると息をするのも苦しいの。' },
      { speaker: '水草守ミオ', portrait: '🌿', text: 'この運河の奥にある「浄化の水晶」を取り戻せば、チナンパの水草フィルターが蘇って水が澄み渡るはず！\n出発前に、きれいな水草の恵みで体を癒やしてあげるね♪' }
    ]
  },

  npc_nox: {
    chapterSub: 'CHAPTER 2',
    chapterTitle: '古の石門と外来種の脅威',
    logTitle: '第2章：記録官ノクスと外来種問題',
    logSummary: '北西の古運河でノクスから、かつて食料用に放流された外来魚（ティラピアやコイ）が増えすぎ、ウーパーの卵やエサを奪っている現状を聞いた。\n🌍 豆知識：現在の保護活動では、運河の入口に竹や網のフィルター柵を設けて外来魚の侵入を防ぎ、ウーパー専用の安全な「避難区（レフュジア）」を作る取り組みが進んでいます。',
    lines: [
      { speaker: '記録官ノクス', portrait: '📜', text: '気をつけろ、若いの。この北西の古運河には「外来ティラピア」が群れをなしている。' },
      { speaker: '記録官ノクス', portrait: '📜', text: '昔、人間の暮らしのために放流された外来魚たちが、天敵のいないこの湖で一気に増えてしまったんだ。\nウーパーの卵やエサを食べ尽くしてしまい、本来の生態系のバランスが崩れている。' },
      { speaker: '記録官ノクス', portrait: '📜', text: '運河の奥にある「共生の水晶」を取り戻せば、外来魚の侵入を防ぐ自然の石門バリアが蘇る。\n……これを持っていけ。運河で見つけた真珠だ。長老のところで力を高めるといい。' }
    ]
  },

  npc_sora: {
    chapterSub: 'CHAPTER 3',
    chapterTitle: '枯れゆく冷たい湧き水と水温上昇',
    logTitle: '第3章：泉守ソラと温暖化・都市化',
    logSummary: '南東の湧き水洞窟でソラと出会い、都市の拡大と温暖化で水温が上がり、冷たい水（15〜20℃）を必要とするウーパーの居場所が失われつつあることを知った。\n🌍 豆知識：ウーパールーパーは水温24℃を超えると強いストレスを受けます。木陰を作るヤナギの植樹や地下湧き水の保全が命を守ります。',
    lines: [
      { speaker: '泉守ソラ', portrait: '💧', text: 'ふぅ……なんだか水がぬるくなってきたね。ぼくはソラ、この洞窟の冷たい湧き水を見守っているんだ。' },
      { speaker: '泉守ソラ', portrait: '💧', text: '湖のまわりの街が大きくなって湿原が埋め立てられ、さらに温暖化も重なって、水がどんどん温まってしまったんだよ。\n熱い汚泥の塊「ヒート・スラッジ」が湧き水の出口をふさいでいるんだ。' },
      { speaker: '泉守ソラ', portrait: '💧', text: '奥にある「湧き水の水晶」を取り戻せば、ひんやり冷たい地下水がまた湖に流れ込むよ！\nぼくの「涼風のお守り」をあげるね。浄化バブルの力が強くなるよ！' }
    ]
  },

  crystal_0: {
    memory: true,
    logTitle: '再生の記憶①：浄化の水晶（チナンパの恵み）',
    logSummary: '【環境再生】チナンパの水草が汚れを吸い込み、プラごみのない透明な運河が蘇る記憶を取り戻した！',
    lines: [
      { speaker: '再生の記憶', portrait: '💎', text: '――「浄化の水晶」が輝き、チナンパの豊かな水草が水をろ過する情景が浮かび上がった！' },
      { speaker: '自然の声', portrait: '🌿', text: '『ごみを減らし、水草と泥の島「チナンパ」を守れば、水は自らきれいになる力を取り戻す……』' },
      { speaker: '自然の声', portrait: '🌿', text: '『透き通った水の中で、小さなウーパーたちが安心して息をできるようになるよ！』' }
    ]
  },

  crystal_1: {
    memory: true,
    logTitle: '再生の記憶②：共生の水晶（安全な避難区）',
    logSummary: '【環境再生】自然の柵で外来魚と棲み分け、ウーパーの卵と命を守る「避難区（レフュジア）」の知恵を取り戻した！',
    lines: [
      { speaker: '再生の記憶', portrait: '💎', text: '――「共生の水晶」が共鳴し、竹と水草のフィルター柵が穏やかな運河を守る姿が映し出された！' },
      { speaker: '自然の声', portrait: '🐟', text: '『外来種をただ憎むのではなく、自然の仕切りで安全な避難区を作れば、在来種も未来へ命をつなげる……』' }
    ]
  },

  crystal_2: {
    memory: true,
    logTitle: '再生の記憶③：湧き水の水晶（冷たい水と緑）',
    logSummary: '【環境再生】湖岸のヤナギの木陰と地下からの冷たい湧き水が、ウーパーの適温（15〜20℃）を守る記憶を取り戻した！',
    lines: [
      { speaker: '再生の記憶', portrait: '💎', text: '――「湧き水の水晶」から、ひんやりと澄んだ冷たい水流が溢れ出した！' },
      { speaker: '自然の声', portrait: '💧', text: '『水辺の緑を増やし、地下の湧き水を守り続ければ、暑い夏でもウーパーたちが涼しく暮らせるよ！』' }
    ]
  },

  seal_broken: {
    chapterSub: 'FINAL CHAPTER',
    chapterTitle: 'ヘドロの澱み・湖の最終浄化！',
    logTitle: '最終章：汚染源への挑戦',
    logSummary: '「浄化」「共生」「湧き水」の3つの再生水晶が共鳴し、南西「ヘドロの澱み」を覆っていた汚染バリアが解かれた。いよいよヘドロ・リヴァイアサンの浄化へ！',
    lines: [
      { speaker: '3つの再生水晶', portrait: '✨', text: '「浄化」「共生」「湧き水」――3つの水晶がひとつに響き合い、南西の汚染バリアを打ち砕いた！' },
      { speaker: '長老ルミナス（心の声）', portrait: '🧙‍♂️', text: '『見事じゃ！ 3つの自然再生の力が揃ったことで、南西「ヘドロの澱み」へ入れるようになったぞ！』' },
      { speaker: '長老ルミナス（心の声）', portrait: '🧙‍♂️', text: '『そこに潜む「ヘドロ・リヴァイアサン」を浄化できれば、ソチミルコ湖に本当の平和が戻る。準備を整えて向かうのじゃ！』' }
    ]
  },

  boss_intro: {
    logTitle: '最終決戦：ヘドロ・リヴァイアサン',
    logSummary: 'プラごみ・汚水・熱が渦巻く「ヘドロ・リヴァイアサン」と対峙した。3つの再生の力を胸に、最後の浄化バトルが始まる！',
    lines: [
      { speaker: 'ヘドロ・リヴァイアサン', portrait: '☣️', text: '『ゴボボボ……捨テラレタゴミ、濁ッタ水、熱イ風……\nソチミルコ湖ハ、モウ元ニハ戻ラナイ……！』' },
      { speaker: '語り部', portrait: '🌊', text: '湖のすべての環境問題が渦巻いた巨大な化身を前に、3つの水晶がまばゆく光る！\n――浄化バブルとスキルを駆使して、ヘドロ・リヴァイアサンを浄化しよう！' }
    ]
  },

  boss_outro: {
    memory: true,
    chapterSub: 'EPILOGUE',
    chapterTitle: '未来へつなぐ碧のソチミルコ湖',
    logTitle: 'エピローグ：未来へつなぐ碧の湖',
    logSummary: 'ヘドロ・リヴァイアサンは完全に浄化され、ソチミルコ湖に美しい水草と冷たい湧き水が戻った。ウーパーたちと人間が共に自然を守る新しい未来が始まる！',
    lines: [
      { speaker: '語り部', portrait: '✨', text: '最後の一撃が放たれた瞬間、3つの再生水晶が光り輝き、巨大なヘドロの渦を透き通る泡へと浄化していった――！' },
      { speaker: '水草守ミオ', portrait: '🌿', text: '「見て！ 運河の水がこんなに透き通ってる！ 水草も生き生きと揺れているよ！」' },
      { speaker: '記録官ノクス', portrait: '📜', text: '「自然の石門も機能して、ウーパーの避難区が守られたぞ。これなら次の世代も安心だ。」' },
      { speaker: '泉守ソラ', portrait: '💧', text: '「湧き水も冷たくて気持ちいいよ！ ……ねえ、この美しい湖をずっと守り続けるために、これから何がいちばん大切だと思う？」',
        choices: [
          {
            label: '「チナンパの伝統農法と水草の力を、人間たちと一緒に育てていこう！」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '「うむ！ 人の暮らしと自然の再生が手を取り合うチナンパこそ、ソチミルコ湖の希望の光じゃ！」' }
          },
          {
            label: '「世界中の人たちに、ウーパーのふるさとの大切さを知ってもらおう！」',
            reply: { speaker: '長老ルミナス', portrait: '🧙‍♂️', text: '「そうじゃな！ まずは知ること、関心を持つことが、小さな命を守る大きな一歩になるのじゃ！」' }
          }
        ]
      },
      { speaker: '語り部', portrait: '🌎', text: '透明な光が差し込むソチミルコ湖で、小さなウーパールーパーたちは今日も優雅に泳いでいる。\n――私たちが水と自然を大切に想うかぎり、この碧の楽園は未来へと受け継がれていく。' }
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
          <div class="log-entry-body">${l.summary.replace(/\n/g, '<br />')}</div>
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

# Foxfire · 狐灯夜行

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zhoutong9261/foxfire-echo/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zhoutong9261/foxfire-echo/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Carry a flame through five rooms before the moon goes dark. Every third card plays twice. Should you spend your Echo on a burning flock, or keep it for the next attack?

![A fox faces two spirits at Moonlit Pass](screenshots/1-moonlit.jpg)

## Play offline

Open [game/index.html](game/index.html) in desktop Chrome. No install or server is needed. Click **中** for Chinese. The game remembers language and sound settings if browser storage is available. A page reload starts a fresh journey.

- Click a foe or use **← →** to aim. Hover a foe to see its *next* move. The plaque above it shows the move it will make this turn.
- Click a card, press **1–7**, or drag a card onto a foe. Hover to preview the result. Right-click or hold **Shift** with its number to keep one card in your next hand of five.
- **Space** ends your turn. Your energy refills to three and unused Block expires. When your draw pile runs out, your discards are shuffled back in. Cards marked Vanish stay out until the next battle.
- **D** opens your deck, **A** shows the route, **L** opens the last 40 battle actions, **H** shows the guide, **Esc** closes it, and **M** toggles audio.
- Fight an elite for a charm and an upgraded reward option, or rest and improve your deck. Skip a reward to heal. The fourth room can also let you remove a card.
- Echo charge carries across turns within a battle. Echo during the Hollow Crown’s Eclipse turn to interrupt it. After victory or defeat, replay the same seed or start a different journey.
- Press **R** for a fresh run or try **Nightfall**. In Nightfall, foes have 20% more health rounded up and two extra Power. Your opening hand is shuffled. Ordinary and elite foes can start at different points in their attack patterns. Hover to read one turn ahead.

## 离线试玩

用桌面 Chrome 打开 [game/index.html](game/index.html)，点右上角「中」。选中夜鸦，依次打出「烬符」「回音铃」「火莲」，可以看到灼烧与回响如何配合。打完一张后手牌会补位，开局这套连招可以连按三次 **3**。右键留一张牌，空格结束回合，按 **H** 看说明。终点的噬月王准备吞月时，在该回合触发回响就能打断它。

按 **L** 能翻看本场最近 40 次行动。按 **R** 可选择普通重开或进入「永夜挑战」。永夜模式随机起手，普通敌人和精英的初始行动也会变化，敌人生命提高 20% 并向上取整，攻击提升 2 点。

## Build and verify

Run these commands in PowerShell at the repository root with Node.js 22.18 or newer.

```powershell
node tests/rules.cjs
$env:MAKEFUN_OUTPUT_DIR = 'out'
node main.ts
```

The game uses classic browser scripts, five original image assets made with OpenAI image generation, inline vector symbols and a synthesized Web Audio score. The entry point copies the static game and four unedited Chrome captures to the output directory, then writes the dossier using the competition's unmodified library. The rules test uses Node's standard library and requires no browser.

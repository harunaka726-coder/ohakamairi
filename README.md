# ポケットメモリアル - スマホでお墓参り / Pocket Memorial - Still Here

地元が遠くてお墓参りに行けない人、墓じまいをした人、物理的なお墓を持たない人向けの、静かでミニマルな追悼・手入れ Web アプリ（PWA）。

## コンセプト

- **広告ゼロ・ログイン不要・端末内完結**（`localStorage`）
- 草取り・磨き・お供えの 1〜2 分の手入れ体験
- 日本語 / 英語、和型・洋型・庭・フレームの切り替え
- 季節の背景は日付に合わせて自動切替

## 技術

- Next.js (App Router) + TypeScript + Tailwind CSS
- Lucide React
- データはすべてブラウザ内。バックエンドなし

## 開発

```bash
npm install
npm run dev
```

## 主な機能

1. 故人プロフィール登録（サンプル空間あり）
2. 命日・回忌カウンター / `.ics` ダウンロード / 通知許可
3. 草・落ち葉のタップ除去、墓石のなぞり磨き
4. お供えプリセット＋一言メモ＋カスタム写真
5. 静かなカレンダー＆1行ログ（ストリークなし）
6. JSON バックアップ / 復元 / プロフィールのみ書き出し
7. 「きれいにしておきました」シェアカード
8. 匿名計測ラッパー（`lib/analytics.ts`）とプレミアムフラグ準備

## ディレクトリ

```
src/
  app/           # Next.js App Router
  components/    # UI
  hooks/         # useAppStore（localStorage）
  i18n/          # ja / en
  lib/           # types, dates, memorial, ics, analytics, premium
```

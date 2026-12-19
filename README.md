# jibunno-studio

## スタジオ・TRAIL GRAPH・商品特集の一覧

一覧の正本は `studio-catalog.js` の `StudioCatalog.create()`。3画面のHTMLに商品カードを個別に足す必要はありません。

1. 既存型の追加は同じ型の定義を複製し、スタジオID、旧ID・別名、BASE商品URL、表示名、価格・素材別価格、サムネイル、型紙と部品を設定します。アシンメは同ファイルの `catalog`、クッカーは同ファイルの `cooker` にあります。画像パスはスタジオ直下から指定します。
2. 一覧から外すときは定義を外すか、該当商品の `previewOnly` を true にします。アシンメは該当する型の登録を外します。旧URLや旧下書きの移行先がある場合は、移行先の `oldIds` に旧IDを追加します。
3. 種別は `families`、並び順は `compare` で決まります。同じ種別ではA4、A3の順、各サイズ内では固定、可変の順です。新しい型紙方式を作る場合はスタジオの描画・入稿と配置方法も実装し、引き継ぎは1柄の `single`、2柄対応の `pair` から選びます。未対応の型は設定ページへのリンクになります。
4. `node --test tests/studio-catalog.test.mjs tests/asym-marks.test.mjs tests/plate-leg-page.test.mjs` でID・画像・並び・折り印を確認します。公開前に3画面の一覧、商品への直リンク、1柄と2柄の引き継ぎを実機でも確認します。

TRAIL GRAPHは StudioCatalog.trailItems() の図案対応品と立体模型のみを掲載し、その他の3D製作品は除外します。Ti400・Ti570は固定型紙のままクッカーケースに分類します。アシンメ可変はA4 40〜60mm・A3 60〜80mmを1mm刻みで受付、変更時は受信側も照合します。

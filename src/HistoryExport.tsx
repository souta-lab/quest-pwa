import { useState } from "react";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";
import { api } from "./api";
import {
  historyToCsv,
  type HistoryExport as HistoryExportData,
} from "../shared/history-export";

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function HistoryExport({
  busy,
  perform,
}: {
  busy: boolean;
  perform: (fn: () => Promise<void>) => void;
}) {
  const [summary, setSummary] = useState<string>("");
  const stamp = () => new Date().toISOString().slice(0, 10);
  const fetchData = () => api<HistoryExportData>("/history-export");
  return (
    <section className="card history-export">
      <div className="section-title">
        <h3>
          <Download size={20} /> 学習履歴のエクスポート
        </h3>
      </div>
      <p>
        これまでの回答履歴（日時・科目・正誤・ヒント使用・復習期限など）と模試の記録を、自分のデータとしてダウンロードできます。JSONはバックアップや他ツールへの取り込みに、CSVは表計算ソフトでの集計に使えます。
      </p>
      {summary && <p className="muted">{summary}</p>}
      <div className="history-export-actions">
        <button
          className="button"
          disabled={busy}
          onClick={() =>
            perform(async () => {
              const data = await fetchData();
              download(
                `quest-history-${stamp()}.json`,
                JSON.stringify(data, null, 2),
                "application/json",
              );
              setSummary(
                `回答 ${data.summary.totalAnswers} 件を JSON で保存しました。`,
              );
            })
          }
        >
          <FileJson size={18} />
          JSONでダウンロード
        </button>
        <button
          className="button"
          disabled={busy}
          onClick={() =>
            perform(async () => {
              const data = await fetchData();
              download(
                `quest-history-${stamp()}.csv`,
                historyToCsv(data),
                "text/csv;charset=utf-8",
              );
              setSummary(
                `回答 ${data.summary.totalAnswers} 件を CSV で保存しました。`,
              );
            })
          }
        >
          <FileSpreadsheet size={18} />
          CSVでダウンロード
        </button>
      </div>
    </section>
  );
}

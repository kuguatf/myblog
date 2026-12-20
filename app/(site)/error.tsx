"use client";

export default function SiteError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap">
      <div className="notfound">
        <div className="code">500</div>
        <h2>这一页没取到内容</h2>
        <p>{error.message || "服务端出错了，日志里有堆栈。"}</p>
        <button className="btn" type="button" onClick={reset}>
          重试
        </button>
      </div>
    </div>
  );
}

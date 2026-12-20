import Link from "next/link";

export default function SiteNotFound() {
  return (
    <div className="wrap">
      <div className="notfound">
        <div className="code">404</div>
        <h2>这一页不在架上</h2>
        <p>可能是链接拼错了，也可能它已经下架。</p>
        <Link className="btn" href="/">
          回到首页
        </Link>
      </div>
    </div>
  );
}

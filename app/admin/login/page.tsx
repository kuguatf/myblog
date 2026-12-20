import Link from "next/link";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "登录后台" };

export default function AdminLoginPage() {
  return (
    <div className="stage">
      <div className="left">
        <div className="txt">
          <div className="k">fang·notes / admin</div>
          <h1>
            这里没有开放注册，
            <br />
            只有一把钥匙。
          </h1>
          <p>写完的文章会先落进草稿，再由你决定哪一篇算是完成。后台只有一个人用，所以它很简单。</p>
        </div>
      </div>

      <div className="right">
        <div className="login-card">
          <div className="brand">
            fang<span>·</span>notes
            <Link href="/">回到站点 →</Link>
          </div>
          <h2>登录后台</h2>
          <p className="sub">用 .env 里配置的管理员账号。会话有效期 7 天，换设备需要重新登录。</p>
          <LoginForm />
          <div className="login-foot">
            会话是签名过的 JWT Cookie，服务端不存 session 表。
            <br />
            忘记密码：改 <code>ADMIN_PASSWORD_HASH</code> 再重启。
          </div>
        </div>
      </div>
    </div>
  );
}

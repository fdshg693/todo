# TODO

## セットアップ

```powershell
pnpm install
$env:ADMIN_PASSWORD = '8文字以上のパスワード'
pnpm auth-admin create admin    # 最初の管理者を作成
Remove-Item Env:ADMIN_PASSWORD
pnpm dev
```

## タグ

- タグはユーザーごとに定義し、他のユーザーには見えない（TODO 自体は全ユーザー共有）
- 1 つの TODO に複数のタグを付けられる
- 一覧で複数のタグを選ぶと、すべてを持つ TODO だけが表示される

## ログインとロックアウト

- 一般ユーザーは管理者が `/admin` で作成する
- パスワードを連続 5 回間違えるとロックされる（`LOGIN_MAX_ATTEMPTS` で変更可）
- ロックの解除は管理者が `/admin` で行う
- 管理者全員がロックされた場合は、サーバー上で `pnpm auth-admin unlock <ユーザー名>`

本番では HTTPS が必要（セッション Cookie に `Secure` が付く）。

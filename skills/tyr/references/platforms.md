# Plataformas

## GitHub (`gh`)

URL: `https://github.com/{owner}/{repo}/pull/{n}`.

| Paso | Comando |
| --- | --- |
| Metadatos | `gh pr view {url} --json number,title,body,headRefName,baseRefName,headRefOid,baseRefOid,author,url` |
| Usuario actual | `gh api user -q .login` |
| Diff | `gh pr diff {url}` (unified, lado nuevo = `+`) |
| Archivo en head | `gh api "repos/{owner}/{repo}/contents/{path}?ref={sha}" -H "Accept: application/vnd.github.raw"` |
| Archivo en base | El mismo comando con `ref={baseRefOid}`; un 404 significa que el archivo es nuevo en la PR |
| Diff desde la última revisión | `gh api "repos/{owner}/{repo}/compare/{sha anterior}...{headRefOid}" -H "Accept: application/vnd.github.diff"`. Antes, `gh api "repos/{owner}/{repo}/compare/{sha anterior}...{headRefOid}" -q .status`: si no es `ahead` (p. ej. `diverged` tras un force-push) o falla, usa el mapa completo |
| Comentarios generales (resumen y ledger anteriores) | `gh api repos/{owner}/{repo}/pulls/{n}/reviews --paginate` (cuerpo de cada revisión) y `gh api repos/{owner}/{repo}/issues/{n}/comments --paginate` |
| Comentarios inline | `gh api repos/{owner}/{repo}/pulls/{n}/comments --paginate` (`id`, `path`, `line`, `original_line`, `commit_id`, `body`, `in_reply_to_id`) |
| Hilos (para resolver) | GraphQL `repository.pullRequest(number).reviewThreads(first:100){nodes{id isResolved isOutdated comments(first:1){nodes{databaseId}}}}` |
| Responder en hilo | `gh api repos/{owner}/{repo}/pulls/{n}/comments/{id}/replies -f body=@-` |
| Resolver hilo | `gh api graphql -f query='mutation($t:ID!){resolveReviewThread(input:{threadId:$t}){thread{isResolved}}}' -f t={threadId}` |
| Comentario general (aviso de tamaño) | `gh api repos/{owner}/{repo}/issues/{n}/comments -F body=@too-large.md` |
| Buscar el aviso de tamaño | `gh api repos/{owner}/{repo}/issues/{n}/comments --paginate` y buscar `<!-- tyr:too-large -->` junto con la firma |
| Publicar revisión | `gh api repos/{owner}/{repo}/pulls/{n}/reviews --input review.json` |

`review.json` lleva los comentarios inline nuevos, el resumen y el veredicto en una sola llamada:

```json
{
  "commit_id": "{headRefOid}",
  "event": "APPROVE | REQUEST_CHANGES | COMMENT",
  "body": "{assets/summary.md}",
  "comments": [
    { "path": "src/a.php", "line": 42, "side": "RIGHT", "start_line": 40, "start_side": "RIGHT", "body": "{assets/comment.md}" }
  ]
}
```

- Omite `start_line`/`start_side` en comentarios de una línea.
- GitHub no deja aprobar ni pedir cambios en una PR propia: si `author.login` == usuario actual, o si la primera línea no vacía del `body` es la cabecera `> **Recreated from Bitbucket** [...], opened by **<Nombre>** ...` y `<Nombre>` coincide con `git config --global user.name` (sin distinguir mayúsculas, tildes ni espacios repetidos), la PR es propia: usa `"event": "COMMENT"` y dilo en la salida.
- `COMMENT` is also the event when the human chose comment only in the preview (SKILL step 8).
- Escribe `review.json` en el scratchpad, no en el repo.

## Bitbucket (MCP Atlassian)

URL: `https://bitbucket.org/{workspace}/{repo}/pull-requests/{n}`. `workspaceId` = workspace, `repoId` = repo, `prId` = n (número).

Usa solo nombres devueltos por `discover`. Estos existen hoy:

| Paso | Operación | Herramienta |
| --- | --- | --- |
| Metadatos (rama, head SHA, autor) | `getBitbucketRepoPullRequest` | `executeRead` |
| Diff | `getBitbucketRepoPullRequestDiff` | `executeRead` |
| Comentarios | `listBitbucketRepoPullRequestComments` (`pagelen: 100`, itera `page`) | `executeRead` |
| Comentario inline | `addBitbucketRepoPullRequestComment` con `content`, `inlinePath`, `inlineToLine` (+ `inlineToLineStart` si es rango) | `executeWrite` |
| Responder en hilo | `addBitbucketRepoPullRequestComment` con `parentCommentId` | `executeWrite` |
| Resumen | `addBitbucketRepoPullRequestComment` sin `inline*` | `executeWrite` |
| Aviso de tamaño | `addBitbucketRepoPullRequestComment` sin `inline*` con `assets/too-large.md`. Para saber si ya existe, busca en los comentarios el título `## ⚖️ Tyr · PR too large` (o el antiguo `## ⚖️ Tyr · PR demasiado larga`) con la firma (Bitbucket puede no conservar el comentario HTML) | `executeWrite` / `executeRead` |
| Mis PRs con revisión pedida (modo `nightly`, solo lectura) | `listMyBitbucketReviewRequests` (`workspaceId`, `state`, `draft`, `pagelen`); incluye PRs ya aprobadas | `executeRead` |
| Resolver hilo | `resolveBitbucketRepoPullRequestComment` (`commentId` del comentario raíz) | `executeWrite` |
| Aprobar | `approveBitbucketRepoPullRequest` | `executeWrite` |
| Pedir cambios | `requestChangesOnBitbucketRepoPullRequest` | `executeWrite` |

- Pasa `cloudId` (de `getAccessibleAtlassianResources`) si la herramienta lo exige.
- Bitbucket no tiene bloques `suggestion`: el fix va como bloque de código normal.
- Contenido de un archivo en head: `discover` "get file source from bitbucket repository"; si no hay operación, usa un checkout local con `git fetch origin {rama} && git show {sha}:{path}`.
- Contenido en base: lo mismo con el hash de `destination.commit.hash` de `getBitbucketRepoPullRequest` (o `git show {hash base}:{path}`). Si el archivo no existe en base, es nuevo en la PR.
- Diff desde la última revisión: `discover` "diff between two commits bitbucket repository"; con checkout local, `git diff {sha anterior} {sha head}` tras `git fetch`. Si no hay operación, el SHA anterior no está o no es ancestro del head (`git merge-base --is-ancestor`), usa el mapa completo.
- Comment only (chosen in the preview): publish the comments and the summary and call neither `approveBitbucketRepoPullRequest` nor `requestChangesOnBitbucketRepoPullRequest`. An approval or change request from an earlier Tyr review stays as it is; say so in the output.
- Cambio de veredicto: si Tyr pidió cambios antes y ahora aprueba (o al revés), `discover` "remove request changes" / "unapprove bitbucket pull request" y retira el estado anterior antes de poner el nuevo, si la operación existe.
- Si un comentario inline falla porque la línea no está en el diff, no lo reintentes como comentario general: descártalo y repórtalo.

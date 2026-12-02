# NexDesk — site oficial

Site institucional estático em React, TypeScript e Vite. Ele não contém nem modifica o aplicativo desktop. A página consulta a API pública do GitHub Releases no navegador e não usa tokens.

## Desenvolvimento local

Requer Node.js 20 ou superior. O projeto usa npm e package-lock.json.
~~~sh
npm ci
npm run dev
~~~

Build estático: npm run build. Prévia do build: npm run preview. O resultado é gerado em dist/.

## Releases e downloads

Em src/config/site.ts, owner e repository identificam o repositório público oficial que realmente publica as Releases do aplicativo. Eles permanecem vazios até esse repositório independente NexDesk ser definido. Não use o repositório antigo da BemSoft nem invente um destino. Sem essa configuração, os botões de download ficam desabilitados e o site informa que os downloads ainda não estão configurados.

A página consulta releases/latest no navegador sem token. Só mostra dados válidos devolvidos pelo GitHub. A seleção de instalador e versão portátil exige nomes de assets identificáveis; casos ambíguos deixam o download desabilitado. Arquivos e links de Releases não são inventados pelo site.

## GitHub Pages

### Primeira publicação

1. Crie no GitHub um repositório novo chamado nexdesk-site, sob a conta ou organização oficial NexDesk. Não reutilize o repositório antigo da BemSoft.
2. Copie o conteúdo desta pasta para a raiz do novo repositório, incluindo package.json, package-lock.json, src, public e .github/workflows/deploy.yml. O repositório deve ter a branch principal chamada main.
3. Antes do primeiro push, em Settings → Pages, selecione GitHub Actions em Build and deployment. Autorize GitHub Actions para o repositório se o GitHub solicitar.
4. Em uma cópia local do novo repositório, faça o primeiro commit e push para main. O workflow executará npm ci, npm test e npm run build; se tudo passar, publica o artefato em GitHub Pages. Também é possível executar manualmente pelo separador Actions.
5. Acompanhe o workflow Publish NexDesk Site no separador Actions. O URL de publicação aparece no job de deploy e em Settings → Pages.

Os comandos abaixo são um modelo para executar manualmente depois de criar o repositório vazio. Substitua USUARIO pelo owner escolhido; não os execute nesta etapa:

~~~sh
git init -b main
git add .
git commit -m "Add NexDesk site"
git remote add origin https://github.com/USUARIO/nexdesk-site.git
git push -u origin main
~~~

Para um GitHub Pages de projeto chamado nexdesk-site, o URL esperado é https://USUARIO.github.io/nexdesk-site/. O owner ainda precisa ser definido, portanto este documento não presume username nem URL oficial.

O workflow deriva o caminho-base, canonical e sitemap de GITHUB_REPOSITORY. Para domínio próprio, configure a variável de repositório SITE_URL com a URL HTTPS final, prepare DNS e domínio em Settings → Pages e adicione public/CNAME com o domínio. O build então usa raiz / e gera canonical, robots.txt e sitemap.xml apropriados.

A primeira execução válida do workflow em main faz a publicação. Apenas preparar este workflow localmente não publica nada.

## Verificações de conteúdo e identidade

Os textos de privacidade e termos são rascunhos sujeitos a revisão jurídica. Complete apenas com informações verificadas antes de tornar as páginas documentos oficiais.

O favicon SVG existente é ligado ao HTML do site. Não foram disponibilizados uma marca oficial em arquivo, imagem social OG ou capturas reais do aplicativo; não foram criados assets fictícios. A imagem ilustrativa da página é identificada como conceitual. O conteúdo comercial evita confirmar funções não verificadas no aplicativo.

## Verificação local

~~~sh
npm test
npm run build
~~~

Os testes de GitHub Releases usam URLs example apenas como fixtures automatizadas; elas não são links de produção. A configuração de Releases real permanece vazia até o repositório oficial ser escolhido.

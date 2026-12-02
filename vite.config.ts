import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const githubRepository = process.env.GITHUB_REPOSITORY ?? ''
const [githubOwner, repositoryName] = githubRepository.split('/')
const configuredSiteUrl = process.env.SITE_URL?.trim()
const rawSiteUrl = configuredSiteUrl
  ? configuredSiteUrl
  : process.env.GITHUB_PAGES === 'true' && githubOwner && repositoryName
    ? `https://${githubOwner}.github.io/${repositoryName}/`
    : ''
const siteUrl = rawSiteUrl ? normalizeSiteUrl(rawSiteUrl) : ''

function normalizeSiteUrl(value: string) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.search || url.hash) throw new Error('SITE_URL must be an HTTPS URL without query parameters or a fragment.')
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}/`
}

function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
}

// Project Pages use /<repository>/; setting SITE_URL indicates a custom-domain build.
const base = process.env.GITHUB_PAGES === 'true'
  ? configuredSiteUrl ? '/' : `/${repositoryName || 'nexdesk-site'}/`
  : '/'

const siteMetadata: Plugin = {
  name: 'nexdesk-site-metadata',
  transformIndexHtml(html: string) {
    if (!siteUrl) return html.replace('<!-- SITE_CANONICAL -->', '')
    const safeUrl = siteUrl.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
    return html.replace('<!-- SITE_CANONICAL -->', `<link rel="canonical" href="${safeUrl}"><meta property="og:url" content="${safeUrl}">`)
  },
  async closeBundle() {
    if (!siteUrl) return
    if (this.meta.watchMode) return
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeXml(siteUrl)}</loc></url>\n  <url><loc>${escapeXml(`${siteUrl}privacidade.html`)}</loc></url>\n  <url><loc>${escapeXml(`${siteUrl}termos.html`)}</loc></url>\n</urlset>\n`
    await Promise.all([
      import('node:fs/promises').then(({ writeFile }) => writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`, 'utf8')),
      import('node:fs/promises').then(({ writeFile }) => writeFile('dist/sitemap.xml', sitemap, 'utf8')),
    ])
  },
}

export default defineConfig({ plugins: [react(), siteMetadata], base })

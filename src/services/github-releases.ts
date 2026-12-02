import { githubConfig } from '../config/site'

export type ReleaseAsset = { name: string; size: number; browser_download_url: string }
export type LatestRelease = { tag_name: string; published_at: string; body: string | null; html_url: string; assets: ReleaseAsset[] }
export type ReleaseResult =
  | { kind: 'ready'; release: LatestRelease; installer?: ReleaseAsset; portable?: ReleaseAsset }
  | { kind: 'loading' | 'unconfigured' | 'unavailable' | 'empty' }

type ReleaseOptions = { apiUrl?: string; fetcher?: typeof fetch; timeoutMs?: number }
type ApiRelease = { tag_name?: unknown; published_at?: unknown; body?: unknown; html_url?: unknown; assets?: unknown; draft?: unknown; prerelease?: unknown }

function isGitHubUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'github.com'
  } catch {
    return false
  }
}

function validAssets(value: unknown): ReleaseAsset[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.flatMap((item): ReleaseAsset[] => {
    if (!item || typeof item !== 'object') return []
    const asset = item as Record<string, unknown>
    if (typeof asset.name !== 'string' || !asset.name.trim() || !Number.isFinite(asset.size) || (asset.size as number) < 0 || !isGitHubUrl(asset.browser_download_url)) return []
    return [{ name: asset.name, size: asset.size as number, browser_download_url: asset.browser_download_url }]
  })
}

function parseRelease(value: unknown): LatestRelease | undefined {
  if (!value || typeof value !== 'object') return undefined
  const release = value as ApiRelease
  const assets = validAssets(release.assets)
  if (release.draft !== false || release.prerelease !== false || !assets) return undefined
  if (typeof release.tag_name !== 'string' || !release.tag_name.trim()) return undefined
  if (typeof release.published_at !== 'string' || !Number.isFinite(Date.parse(release.published_at))) return undefined
  if (typeof release.body !== 'string' && release.body !== null) return undefined
  if (!isGitHubUrl(release.html_url)) return undefined
  return { tag_name: release.tag_name, published_at: release.published_at, body: release.body, html_url: release.html_url, assets }
}

const portablePattern = /(?:^|[-_.\s])(portable|port[aá]til)(?:[-_.\s]|$)/i
const installerPattern = /(?:^|[-_.\s])(setup|installer|install)(?:[-_.\s]|$)/i
const auxiliaryExecutablePattern = /(?:^|[-_.\s])(uninstall(?:er)?|update(?:r)?|helper|crashpad)(?:[-_.\s]|$)/i

function selectInstallers(assets: ReleaseAsset[]) {
  const executables = assets.filter(asset => asset.name.toLowerCase().endsWith('.exe'))
  const portable = executables.find(asset => portablePattern.test(asset.name))
  const candidates = executables.filter(asset => !portablePattern.test(asset.name) && !auxiliaryExecutablePattern.test(asset.name))
  const explicitlyNamed = candidates.filter(asset => installerPattern.test(asset.name))
  const installer = explicitlyNamed.length === 1 ? explicitlyNamed[0] : explicitlyNamed.length === 0 && candidates.length === 1 ? candidates[0] : undefined
  return { installer, portable }
}

export async function getLatestRelease(options: ReleaseOptions = {}): Promise<ReleaseResult> {
  const apiUrl = options.apiUrl ?? githubConfig.apiUrl
  if (!apiUrl) return { kind: 'unconfigured' }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 10_000)
  try {
    const response = await (options.fetcher ?? fetch)(apiUrl, {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: controller.signal,
    })
    if (response.status === 404) return { kind: 'empty' }
    if (!response.ok) return { kind: 'unavailable' }
    const payload: unknown = await response.json()
    if (payload && typeof payload === 'object') {
      const status = payload as ApiRelease
      if (status.draft === true || status.prerelease === true) return { kind: 'empty' }
    }
    const release = parseRelease(payload)
    if (!release) return { kind: 'unavailable' }
    return { kind: 'ready', release, ...selectInstallers(release.assets) }
  } catch {
    return { kind: 'unavailable' }
  } finally {
    clearTimeout(timeout)
  }
}

export function formatSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  return bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

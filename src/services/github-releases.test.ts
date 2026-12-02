import { describe, expect, it, vi } from 'vitest'
import { formatSize, getLatestRelease } from './github-releases'

const apiUrl = 'https://api.github.com/repos/example/nexdesk/releases/latest'
const releaseUrl = 'https://github.com/example/nexdesk/releases/tag/v2.3.0'

function asset(name: string, size = 1024, url = `https://github.com/example/nexdesk/releases/download/v2.3.0/${name}`) {
  return { name, size, browser_download_url: url }
}

function release(assets: unknown[] = []) {
  return {
    tag_name: 'v2.3.0', published_at: '2026-11-18T12:00:00Z', body: 'Correções e ajustes.',
    html_url: releaseUrl, draft: false, prerelease: false, assets,
  }
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('GitHub Releases', () => {
  it('does not make a request while the repository is unconfigured', async () => {
    const fetcher = vi.fn<typeof fetch>()
    await expect(getLatestRelease({ apiUrl: '', fetcher })).resolves.toEqual({ kind: 'unconfigured' })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('finds installer and portable executables while ignoring auxiliary and non-executable assets', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(release([
      asset('NexDesk-Setup.exe', 12 * 1024 * 1024),
      asset('NexDesk-Portable.exe', 9 * 1024 * 1024),
      asset('NexDesk-Updater.exe'),
      asset('uninstall.exe'),
      asset('NexDesk-Setup.exe.blockmap'),
      asset('latest.yml'),
      asset('unexpected.exe', 2000, 'https://example.invalid/file.exe'),
    ])))

    const result = await getLatestRelease({ apiUrl, fetcher })
    expect(fetcher).toHaveBeenCalledWith(apiUrl, expect.objectContaining({
      headers: expect.objectContaining({ Accept: 'application/vnd.github+json' }),
    }))
    expect(result.kind).toBe('ready')
    if (result.kind === 'ready') {
      expect(result.release.tag_name).toBe('v2.3.0')
      expect(result.release.html_url).toBe(releaseUrl)
      expect(result.installer?.name).toBe('NexDesk-Setup.exe')
      expect(result.portable?.name).toBe('NexDesk-Portable.exe')
    }
  })

  it('uses a sole unambiguous executable when its name has no setup marker', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(release([asset('NexDesk.exe')])))
    const result = await getLatestRelease({ apiUrl, fetcher })
    expect(result.kind).toBe('ready')
    if (result.kind === 'ready') expect(result.installer?.name).toBe('NexDesk.exe')
  })

  it('does not guess between multiple unmarked executables', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(release([asset('NexDesk.exe'), asset('NexDesk-Tools.exe')])))
    const result = await getLatestRelease({ apiUrl, fetcher })
    expect(result.kind).toBe('ready')
    if (result.kind === 'ready') expect(result.installer).toBeUndefined()
  })

  it('distinguishes missing stable releases from API failures', async () => {
    const missing = vi.fn<typeof fetch>().mockResolvedValue(response({ message: 'Not Found' }, 404))
    const failed = vi.fn<typeof fetch>().mockResolvedValue(response({ message: 'rate limited' }, 403))
    await expect(getLatestRelease({ apiUrl, fetcher: missing })).resolves.toEqual({ kind: 'empty' })
    await expect(getLatestRelease({ apiUrl, fetcher: failed })).resolves.toEqual({ kind: 'unavailable' })
  })

  it('rejects draft, prerelease, malformed metadata, and network failures without showing a version', async () => {
    const draft = vi.fn<typeof fetch>().mockResolvedValue(response({ ...release([]), draft: true }))
    const prerelease = vi.fn<typeof fetch>().mockResolvedValue(response({ ...release([]), prerelease: true }))
    const malformed = vi.fn<typeof fetch>().mockResolvedValue(response({ ...release([]), published_at: 'not-a-date' }))
    const networkFailure = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline'))
    await expect(getLatestRelease({ apiUrl, fetcher: draft })).resolves.toEqual({ kind: 'empty' })
    await expect(getLatestRelease({ apiUrl, fetcher: prerelease })).resolves.toEqual({ kind: 'empty' })
    await expect(getLatestRelease({ apiUrl, fetcher: malformed })).resolves.toEqual({ kind: 'unavailable' })
    await expect(getLatestRelease({ apiUrl, fetcher: networkFailure })).resolves.toEqual({ kind: 'unavailable' })
  })

  it('formats only finite positive asset sizes', () => {
    expect(formatSize(12 * 1024 * 1024)).toBe('12.0 MB')
    expect(formatSize(0)).toBe('')
    expect(formatSize(Number.NaN)).toBe('')
  })
})

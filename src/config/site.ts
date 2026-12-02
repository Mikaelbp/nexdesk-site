/** Fill these values when the official public repository is created. */
export const githubConfig = {
  owner: '',
  repository: '',
  get apiUrl() { return this.owner && this.repository ? `https://api.github.com/repos/${this.owner}/${this.repository}/releases/latest` : '' },
  get releasesUrl() { return this.owner && this.repository ? `https://github.com/${this.owner}/${this.repository}/releases` : '' },
}


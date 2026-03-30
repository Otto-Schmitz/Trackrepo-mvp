import { Octokit } from 'octokit';

export function createOctokit(token: string) {
  return new Octokit({ auth: token });
}

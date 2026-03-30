import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import type { GithubRepo, TrackedRepo } from '../types';

export default function ReposPage() {
  const [githubRepos, setGithubRepos] = useState<GithubRepo[]>([]);
  const [trackedRepos, setTrackedRepos] = useState<TrackedRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | string | null>(null);
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [ghRepos, tracked] = await Promise.all([
        api.get<GithubRepo[]>('/repos/github'),
        api.get<TrackedRepo[]>('/repos'),
      ]);
      setGithubRepos(ghRepos);
      setTrackedRepos(tracked);
    } catch (err) {
      console.error('Erro ao carregar repositórios:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const trackRepo = async (repo: GithubRepo) => {
    setActionLoading(repo.id);
    try {
      await api.post('/repos/track', {
        githubId: repo.id,
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.owner,
        description: repo.description,
      });
      await fetchData();
    } catch (err) {
      console.error('Erro ao monitorar:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const untrackRepo = async (id: string) => {
    setActionLoading(id);
    try {
      await api.delete(`/repos/${id}`);
      await fetchData();
    } catch (err) {
      console.error('Erro ao remover:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredRepos = githubRepos.filter((r) =>
    r.fullName.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {trackedRepos.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-white mb-4">
            Repositórios Monitorados ({trackedRepos.length})
          </h2>
          <div className="grid gap-3">
            {trackedRepos.map((repo) => (
              <div
                key={repo.id}
                className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded-xl px-5 py-4"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${repo.webhookActive ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <div>
                    <a
                      href={`https://github.com/${repo.fullName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white font-medium hover:text-indigo-400 transition-colors"
                    >
                      {repo.fullName}
                    </a>
                    {repo.description && (
                      <p className="text-gray-500 text-sm mt-0.5">{repo.description}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => untrackRepo(repo.id)}
                  disabled={actionLoading === repo.id}
                  className="text-sm text-red-400 hover:text-red-300 hover:bg-red-400/10 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                >
                  {actionLoading === repo.id ? 'Removendo...' : 'Remover'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xl font-bold text-white mb-4">Seus Repositórios no GitHub</h2>
        <input
          type="text"
          placeholder="Buscar repositório..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-500 mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        <div className="grid gap-2">
          {filteredRepos.map((repo) => (
            <div
              key={repo.id}
              className="flex items-center justify-between bg-gray-900/50 border border-gray-800/50 rounded-xl px-5 py-3.5 hover:bg-gray-900 hover:border-gray-700 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium truncate">{repo.fullName}</span>
                  {repo.isPrivate && (
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full flex-shrink-0">
                      Privado
                    </span>
                  )}
                </div>
                {repo.description && (
                  <p className="text-gray-500 text-sm mt-0.5 truncate">{repo.description}</p>
                )}
              </div>
              {repo.isTracked ? (
                <span className="text-sm text-green-400 flex items-center gap-1 flex-shrink-0 ml-4">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Monitorando
                </span>
              ) : (
                <button
                  onClick={() => trackRepo(repo)}
                  disabled={actionLoading === repo.id}
                  className="text-sm bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-1.5 rounded-lg transition-colors disabled:opacity-50 flex-shrink-0 ml-4"
                >
                  {actionLoading === repo.id ? 'Adicionando...' : 'Monitorar'}
                </button>
              )}
            </div>
          ))}
          {filteredRepos.length === 0 && (
            <p className="text-gray-500 text-center py-8">
              {search ? 'Nenhum repositório encontrado.' : 'Nenhum repositório disponível.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

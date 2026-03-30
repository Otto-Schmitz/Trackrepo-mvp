import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { EventsResponse, TrackedRepo, EventType } from '../types';

const EVENT_COLORS: Record<EventType, { bg: string; text: string; label: string }> = {
  COMMIT: { bg: 'bg-green-500/10', text: 'text-green-400', label: 'Commit' },
  PULL_REQUEST: { bg: 'bg-purple-500/10', text: 'text-purple-400', label: 'Pull Request' },
  ISSUE: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', label: 'Issue' },
  COMMENT: { bg: 'bg-blue-500/10', text: 'text-blue-400', label: 'Comentário' },
};

const EVENT_ICONS: Record<EventType, string> = {
  COMMIT: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
  PULL_REQUEST: 'M18 15v3H6v-3H4v3c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-3h-2zM7 9l1.41 1.41L11 7.83V16h2V7.83l2.59 2.58L17 9l-5-5-5 5z',
  ISSUE: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  COMMENT: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z',
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `${diffMin}min atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  if (diffDays < 7) return `${diffDays}d atrás`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatAction(action: string | null): string {
  const actions: Record<string, string> = {
    opened: 'aberto',
    closed: 'fechado',
    reopened: 'reaberto',
    merged: 'merged',
    created: 'criado',
    edited: 'editado',
    deleted: 'deletado',
  };
  return action ? actions[action] || action : '';
}

export default function DashboardPage() {
  const [data, setData] = useState<EventsResponse | null>(null);
  const [repos, setRepos] = useState<TrackedRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRepo, setFilterRepo] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [page, setPage] = useState(1);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '30');
      if (filterRepo) params.set('repositoryId', filterRepo);
      if (filterType) params.set('type', filterType);
      if (filterStartDate) params.set('startDate', filterStartDate);
      if (filterEndDate) params.set('endDate', filterEndDate);

      const result = await api.get<EventsResponse>(`/events?${params}`);
      setData(result);
    } catch (err) {
      console.error('Erro ao carregar eventos:', err);
    } finally {
      setLoading(false);
    }
  }, [page, filterRepo, filterType, filterStartDate, filterEndDate]);

  const fetchRepos = useCallback(async () => {
    try {
      const result = await api.get<TrackedRepo[]>('/repos');
      setRepos(result);
    } catch (err) {
      console.error('Erro ao carregar repos:', err);
    }
  }, []);

  useEffect(() => { fetchRepos(); }, [fetchRepos]);
  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  useEffect(() => { setPage(1); }, [filterRepo, filterType, filterStartDate, filterEndDate]);

  if (repos.length === 0 && !loading) {
    return (
      <div className="text-center py-20">
        <svg className="w-16 h-16 text-gray-700 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
        <h2 className="text-xl font-bold text-white mb-2">Nenhum repositório monitorado</h2>
        <p className="text-gray-500 mb-6">Adicione repositórios para começar a rastrear atividades.</p>
        <Link
          to="/repos"
          className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium px-6 py-3 rounded-xl transition-colors"
        >
          Adicionar Repositórios
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Feed de Atividades</h1>
        {data && (
          <span className="text-sm text-gray-500">{data.total} evento(s) encontrado(s)</span>
        )}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={filterRepo}
            onChange={(e) => setFilterRepo(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todos os repositórios</option>
            {repos.map((repo) => (
              <option key={repo.id} value={repo.id}>
                {repo.fullName}
              </option>
            ))}
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todos os tipos</option>
            <option value="COMMIT">Commits</option>
            <option value="PULL_REQUEST">Pull Requests</option>
            <option value="ISSUE">Issues</option>
            <option value="COMMENT">Comentários</option>
          </select>

          <input
            type="date"
            value={filterStartDate}
            onChange={(e) => setFilterStartDate(e.target.value)}
            placeholder="Data início"
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <input
            type="date"
            value={filterEndDate}
            onChange={(e) => setFilterEndDate(e.target.value)}
            placeholder="Data fim"
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {(filterRepo || filterType || filterStartDate || filterEndDate) && (
          <button
            onClick={() => {
              setFilterRepo('');
              setFilterType('');
              setFilterStartDate('');
              setFilterEndDate('');
            }}
            className="mt-3 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        </div>
      ) : data && data.events.length > 0 ? (
        <div className="space-y-3">
          {data.events.map((event) => {
            const color = EVENT_COLORS[event.type];
            const icon = EVENT_ICONS[event.type];
            return (
              <div
                key={event.id}
                className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl ${color.bg} flex items-center justify-center flex-shrink-0`}>
                    <svg className={`w-5 h-5 ${color.text}`} viewBox="0 0 24 24" fill="currentColor">
                      <path d={icon} />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color.bg} ${color.text}`}>
                            {color.label}
                          </span>
                          {event.action && (
                            <span className="text-xs text-gray-500 font-medium">
                              {formatAction(event.action)}
                            </span>
                          )}
                          <span className="text-xs text-gray-600">
                            {event.repository.fullName}
                          </span>
                        </div>
                        <h3 className="text-white font-medium mt-1.5 break-words">
                          {event.url ? (
                            <a
                              href={event.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-indigo-400 transition-colors"
                            >
                              {event.title}
                            </a>
                          ) : (
                            event.title
                          )}
                        </h3>
                        {event.body && (
                          <p className="text-gray-500 text-sm mt-1 line-clamp-2 break-words">
                            {event.body}
                          </p>
                        )}
                        {event.ref && (
                          <span className="inline-block text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded mt-1.5 font-mono">
                            {event.ref.replace('refs/heads/', '')}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-600 whitespace-nowrap flex-shrink-0">
                        {formatDate(event.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      {event.authorAvatar && (
                        <img
                          src={event.authorAvatar}
                          alt={event.author}
                          className="w-5 h-5 rounded-full"
                        />
                      )}
                      <span className="text-sm text-gray-400">{event.author}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-4 py-2 bg-gray-800 text-gray-300 rounded-lg text-sm hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Anterior
              </button>
              <span className="text-sm text-gray-500">
                Página {data.page} de {data.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page >= data.totalPages}
                className="px-4 py-2 bg-gray-800 text-gray-300 rounded-lg text-sm hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Próxima
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-16">
          <svg className="w-12 h-12 text-gray-700 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-white font-medium mb-1">Nenhuma atividade ainda</h3>
          <p className="text-gray-500 text-sm">
            As atividades aparecerão aqui conforme os eventos acontecem nos seus repositórios monitorados.
          </p>
        </div>
      )}
    </div>
  );
}

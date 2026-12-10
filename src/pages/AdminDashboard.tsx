import React, { useState, useEffect, useMemo } from 'react';
import {
  Map,
  Search,
  AlertCircle,
  Clock,
  CheckCircle,
  TrendingUp,
  Calendar,
  Users,
  MessageSquare
} from 'lucide-react';
import {
  collection,
  query,
  onSnapshot,
  updateDoc,
  doc,
  orderBy as firestoreOrderBy,
  where,
  addDoc,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { DashboardStats, Issue, Comment } from '../types';

const AdminDashboard = () => {
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [denuncias, setDenuncias] = useState<Issue[]>([]);
  const [observacoes, setObservacoes] = useState<Record<string, { observacao: string; previousStatus: string }>>({});
  const [tempStatus, setTempStatus] = useState<Record<string, string>>({});
  const [visibleImages, setVisibleImages] = useState<Record<string, boolean>>({});
  const [comentarios, setComentarios] = useState<Record<string, Comment[]>>({});
  const [novoComentario, setNovoComentario] = useState<Record<string, string>>({});
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    abertas: 0,
    emAndamento: 0,
    resolvidas: 0,
    porCategoria: {} as Record<string, number>,
    tempoMedioResolucao: 0,
  });
  const [periodoAnalise, setPeriodoAnalise] = useState('tudo');
  const [orderBy, setOrderBy] = useState('dataCriacao');
  const [orderDirection, setOrderDirection] = useState('desc');

  useEffect(() => {
    const calcularPeriodo = () => {
      if (periodoAnalise === 'tudo') return null;
    
      const dataAtual = new Date();
      const dataInicial = new Date();
      
      switch(periodoAnalise) {
        case '7dias':
          dataInicial.setDate(dataAtual.getDate() - 7);
          break;
        case '30dias':
          dataInicial.setDate(dataAtual.getDate() - 30);
          break;
        case '90dias':
          dataInicial.setDate(dataAtual.getDate() - 90);
          break;
        case '365dias':
          dataInicial.setFullYear(dataAtual.getFullYear() - 1);
          break;
       }
      return Timestamp.fromDate(dataInicial);
    };

    const q = periodoAnalise === 'tudo' 
      ? query(
          collection(db, 'denuncias'),
          firestoreOrderBy(orderBy, orderDirection as 'asc' | 'desc')
        )
      : query(
          collection(db, 'denuncias'),
          where('dataCriacao', '>=', calcularPeriodo()),
          firestoreOrderBy(orderBy, orderDirection as 'asc' | 'desc')
        );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const denunciasData = querySnapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      })) as Issue[];
      setDenuncias(denunciasData);

      denunciasData.forEach(denuncia => {
        const commentQuery = query(
          collection(db, 'comentarios'),
          where('denunciaId', '==', denuncia.id),
          firestoreOrderBy('dataCriacao', 'desc')
        );
        onSnapshot(commentQuery, (commentSnapshot) => {
          const comments = commentSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Comment[];

          setComentarios(prev => ({
            ...prev,
            [denuncia.id]: comments,
          }));
        });
      });

      const statsCalc: DashboardStats = {
        total: denunciasData.length,
        abertas: 0,
        emAndamento: 0,
        resolvidas: 0,
        porCategoria: {},
        tempoMedioResolucao: 0,
      };

      let tempoTotalResolucao = 0;
      let denunciasResolvidas = 0;

      const hoje = new Date();
      const primeiroDiaMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

      const denunciasMes = denunciasData.filter(denuncia => {
        const dataDenuncia = denuncia.dataCriacao.toDate();
        return dataDenuncia >= primeiroDiaMes && dataDenuncia <= hoje;
      });

      denunciasData.forEach(denuncia => {
        if (denuncia.status) {
          statsCalc[denuncia.status === 'aberto'
            ? 'abertas'
            : denuncia.status === 'em_andamento'
              ? 'emAndamento'
              : 'resolvidas']++;
        }

        if (denuncia.categoria) {
          statsCalc.porCategoria[denuncia.categoria] = (statsCalc.porCategoria[denuncia.categoria] || 0) + 1;
        }

        if (denuncia.status === 'resolvido' && denuncia.dataCriacao && denuncia.dataAtualizacao) {
          try {
            const tempoResolucao = denuncia.dataAtualizacao.toDate().getTime() - denuncia.dataCriacao.toDate().getTime();
            if (!isNaN(tempoResolucao)) {
              tempoTotalResolucao += tempoResolucao;
              denunciasResolvidas++;
            }
          } catch (error) {
            console.error('Erro ao calcular tempo de resolução:', error);
          }
        }
      });

      statsCalc.tempoMedioResolucao =
        denunciasResolvidas > 0 ? tempoTotalResolucao / denunciasResolvidas / (1000 * 60 * 60 * 24) : 0;

      setStats(statsCalc);
    });

    return () => unsubscribe();
  }, [orderBy, orderDirection, periodoAnalise]);

  const handleAddComment = async (denunciaId: string) => {
    if (!auth.currentUser || !novoComentario[denunciaId]?.trim()) return;

    try {
      await addDoc(collection(db, 'comentarios'), {
        denunciaId,
        userId: auth.currentUser.uid,
        userName: 'Administrador',
        texto: novoComentario[denunciaId],
        dataCriacao: new Date(),
        isAdmin: true,
      });

      setNovoComentario(prev => ({
        ...prev,
        [denunciaId]: '',
      }));
    } catch (error) {
      console.error('Erro ao adicionar comentário:', error);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (newStatus === 'resolvido') {
      const denunciaAtual = denuncias.find(d => d.id === id);
      const previousStatus = denunciaAtual ? denunciaAtual.status : 'aberto';
      setTempStatus(prev => ({ ...prev, [id]: newStatus }));
      setObservacoes(prev => ({ ...prev, [id]: { observacao: "", previousStatus } }));
      console.log(`Status "resolvido" selecionado para ${id} — aguardando confirmação.`);
      return;
    } else {
      setTempStatus(prev => {
        const newTemp = { ...prev };
        delete newTemp[id];
        return newTemp;
      });
      setObservacoes(prev => {
        const newObs = { ...prev };
        delete newObs[id];
        return newObs;
      });
      try {
        const denunciaRef = doc(db, 'denuncias', id);
        await updateDoc(denunciaRef, {
          status: newStatus,
          dataAtualizacao: new Date(),
        });
      } catch (error) {
        console.error('Erro ao atualizar o status:', error);
      }
    }
  };

  const confirmarResolucao = async (id: string) => {
    try {
      const obsData = observacoes[id] || { observacao: "" };
      const denunciaRef = doc(db, 'denuncias', id);
      const now = new Date();
      
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 5);
      
      await updateDoc(denunciaRef, {
        status: 'resolvido',
        observacao: obsData.observacao || null,
        dataAtualizacao: now,
        confirmacaoPendente: true,
        prazoConfirmacao: Timestamp.fromDate(deadline),
        previousStatus: 'em_andamento'
      });
      
      setTempStatus(prev => {
        const newTemp = { ...prev };
        delete newTemp[id];
        return newTemp;
      });
      setObservacoes(prev => {
        const newObs = { ...prev };
        delete newObs[id];
        return newObs;
      });
    } catch (error) {
      console.error('Erro ao confirmar resolução:', error);
    }
  };

  const cancelarResolucao = (id: string) => {
    setTempStatus(prev => {
      const newTemp = { ...prev };
      delete newTemp[id];
      return newTemp;
    });
    setObservacoes(prev => {
      const newObs = { ...prev };
      delete newObs[id];
      return newObs;
    });
  };

  const toggleImageVisibility = (id: string) => {
    setVisibleImages(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const formatCPF = (cpf: string) => {
    if (!cpf) return '';
    const cleaned = cpf.replace(/\D/g, '');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };
  
  const formatDate = (date: any) => {
    try {
      if (date && typeof date.toDate === 'function') {
        return new Date(date.toDate()).toLocaleDateString('pt-BR');
      }
      return '';
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '';
    }
  };

  const filteredDenuncias = denuncias.filter(denuncia => {
    const currentStatus = (tempStatus[denuncia.id] && tempStatus[denuncia.id] !== 'resolvido')
      ? tempStatus[denuncia.id]
      : denuncia.status;
    const matchesStatus = filter === 'todos' ? true : currentStatus === filter;
    const matchesSearch =
      denuncia.titulo?.toLowerCase().includes(search.toLowerCase()) ||
      denuncia.userName?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Painel Administrativo</h1>
        <div className="flex space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por título ou denunciante..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="border border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="todos">Todas as Denúncias</option>
            <option value="aberto">Em Aberto</option>
            <option value="em_andamento">Em Andamento</option>
            <option value="resolvido">Resolvido</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <TrendingUp className="h-6 w-6 text-blue-600 mr-2" />
            Desempenho
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">Tempo Médio de Resolução</p>
              <p className="text-2xl font-bold text-gray-900">{stats.tempoMedioResolucao.toFixed(1)} dias</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Taxa de Resolução</p>
              <p className="text-2xl font-bold text-gray-900">
                {((stats.resolvidas / (stats.total || 1)) * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <Users className="h-6 w-6 text-blue-600 mr-2" />
            Engajamento
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">Denúncias este mês</p>
              <p className="text-2xl font-bold text-gray-900">
                {denuncias.filter(d => {
                  if (!d.dataCriacao) return false;
                  const dataDenuncia = d.dataCriacao.toDate();
                  const hoje = new Date();
                  return dataDenuncia.getMonth() === hoje.getMonth() &&
                         dataDenuncia.getFullYear() === hoje.getFullYear();
                }).length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Usuários Ativos</p>
              <p className="text-2xl font-bold text-gray-900">
                {new Set(denuncias.filter(d => d.userId).map(d => d.userId)).size}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <Calendar className="h-6 w-6 text-blue-600 mr-2" />
            Período de Análise
          </h2>
          <select
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            value={periodoAnalise}
            onChange={(e) => setPeriodoAnalise(e.target.value)}
          >
            <option value="tudo">Tudo</option>
            <option value="7dias">Últimos 7 dias</option>
            <option value="30dias">Últimos 30 dias</option>
            <option value="90dias">Últimos 90 dias</option>
            <option value="365dias">Último ano</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Estatísticas</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-red-100 rounded-lg">
              <AlertCircle className="h-8 w-8 text-red-600 mb-2" />
              <div className="text-2xl font-bold text-red-600">{stats.abertas}</div>
              <div className="text-sm text-red-600">Em Aberto</div>
            </div>
            <div className="p-4 bg-yellow-100 rounded-lg">
              <Clock className="h-8 w-8 text-yellow-600 mb-2" />
              <div className="text-2xl font-bold text-yellow-600">{stats.emAndamento}</div>
              <div className="text-sm text-yellow-600">Em Andamento</div>
            </div>
            <div className="p-4 bg-green-100 rounded-lg">
              <CheckCircle className="h-8 w-8 text-green-600 mb-2" />
              <div className="text-2xl font-bold text-green-600">{stats.resolvidas}</div>
              <div className="text-sm text-green-600">Resolvido</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Categorias</h2>
          <div className="space-y-4">
            {Object.entries(stats.porCategoria)
              .sort(([, a], [, b]) => b - a)
              .map(([categoria, quantidade]) => (
                <div key={categoria} className="flex justify-between items-center">
                  <span className="capitalize">{categoria}</span>
                  <div className="w-2/3 bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full"
                      style={{ width: `${(quantidade / (stats.total || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Denúncias Recentes</h3>
              <div className="flex items-center space-x-4">
                <select
                  className="border border-gray-300 rounded-md px-3 py-1"
                  value={orderBy}
                  onChange={(e) => setOrderBy(e.target.value)}
                >
                  <option value="dataCriacao">Data de Criação</option>
                  <option value="status">Status</option>
                  <option value="userName">Denunciante</option>
                </select>
                <button
                  onClick={() => setOrderDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  {orderDirection === 'asc' ? '↑' : '↓'}
                </button>
              </div>
            </div>
          </div>

          {filteredDenuncias.length === 0 ? (
            <div className="bg-gray-50 text-center py-8">
              <Map className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">Nenhuma denúncia encontrada</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredDenuncias.map((denuncia) => {
                const currentStatus = (tempStatus[denuncia.id] && tempStatus[denuncia.id] !== 'resolvido')
                  ? tempStatus[denuncia.id]
                  : denuncia.status;
                return (
                  <div key={denuncia.id} className="p-4 hover:bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-medium">{denuncia.titulo}</h4>
                          <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                            {denuncia.categoria?.charAt(0).toUpperCase() + denuncia.categoria?.slice(1)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">{denuncia.descricao}</p>
                        <p className="text-sm text-gray-500">Localização: {denuncia.localizacao?.endereco}</p>
                        <p className="text-sm text-gray-500">
                          Criado em: <strong>{formatDate(denuncia.dataCriacao)}</strong>
                        </p>
                        <p className="text-sm text-gray-500">
                          Denunciante: {denuncia.userName} (CPF: {formatCPF(denuncia.userCpf)})
                        </p>
                         <div className="mt-2 flex items-center space-x-2">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              currentStatus === 'aberto'
                                ? 'bg-red-100 text-red-800'
                                : currentStatus === 'em_andamento'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {currentStatus === 'aberto'
                              ? 'Em Aberto'
                              : currentStatus === 'em_andamento'
                              ? 'Em Andamento'
                              : 'Resolvido'}
                          </span>
                          <span className="text-xs text-gray-500">{formatDate(denuncia.dataAtualizacao)}</span>
                          {comentarios[denuncia.id]?.length > 0 && (
                            <span className="flex items-center text-xs text-gray-500">
                              <MessageSquare className="h-4 w-4 mr-1" />
                              {comentarios[denuncia.id].length}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {denuncia.imageUrl && (
                      <div className="mt-2">
                        <button
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
                          onClick={() => toggleImageVisibility(denuncia.id)}
                        >
                          {visibleImages[denuncia.id] ? 'Ocultar Imagem' : 'Ver Imagem'}
                        </button>
                        {visibleImages[denuncia.id] && (
                          <div className="mt-2">
                            <img
                              src={denuncia.imageUrl}
                              alt="Imagem da denúncia"
                              className="max-w-full h-auto rounded-md"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {currentStatus !== 'resolvido' && !observacoes[denuncia.id] && (
                      <div className="mt-4">
                        <label className="text-sm font-medium mr-2" htmlFor={`status-${denuncia.id}`}>
                          Alterar status:
                        </label>
                        <select
                          id={`status-${denuncia.id}`}
                          className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                          value={currentStatus}
                          onChange={(e) => handleStatusChange(denuncia.id, e.target.value)}
                        >
                          <option value="aberto">Em Aberto</option>
                          <option value="em_andamento">Em Andamento</option>
                          <option value="resolvido">Resolvido</option>
                        </select>
                      </div>
                    )}

                    {observacoes[denuncia.id] && (
                      <div className="mt-4">
                        <label className="block text-sm font-medium mb-1" htmlFor={`obs-${denuncia.id}`}>
                          Observação (para resolução):
                        </label>
                        <textarea
                          id={`obs-${denuncia.id}`}
                          className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                          placeholder="Insira um comentário..."
                          value={observacoes[denuncia.id].observacao}
                          onChange={(e) =>
                            setObservacoes(prev => ({
                              ...prev,
                              [denuncia.id]: {
                                ...prev[denuncia.id],
                                observacao: e.target.value,
                              }
                            }))
                          }
                        ></textarea>
                        <div className="mt-2 flex space-x-2">
                          <button
                            className="px-4 py-1 bg-green-600 text-white rounded-md text-sm hover:bg-green-700"
                            onClick={() => confirmarResolucao(denuncia.id)}
                          >
                            Confirmar Resolução
                          </button>
                          <button
                            className="px-4 py-1 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
                            onClick={() => cancelarResolucao(denuncia.id)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 space-y-4">
                      <h4 className="font-medium text-sm text-gray-700">Comentários</h4>
                      <div className="space-y-2">
                        {comentarios[denuncia.id]?.map(comment => (
                          <div key={comment.id} className="bg-gray-50 p-3 rounded-lg">
                            <div className="flex justify-between items-start">
                              <span className="text-sm font-medium text-gray-700">
                                {comment.userName}
                                {comment.isAdmin && (
                                  <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                                    Admin
                                  </span>
                                )}
                              </span>
                              <span className="text-xs text-gray-500">
                                {new Date(comment.dataCriacao.toDate()).toLocaleString('pt-BR')}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{comment.texto}</p>
                          </div>
                        ))}
                      </div>
                      {currentStatus !== 'resolvido' && (
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            value={novoComentario[denuncia.id] || ''}
                            onChange={(e) =>
                              setNovoComentario(prev => ({
                                ...prev,
                                [denuncia.id]: e.target.value,
                              }))
                            }
                            placeholder="Adicione um comentário..."
                            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          />
                          <button
                            onClick={() => handleAddComment(denuncia.id)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                          >
                            Enviar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
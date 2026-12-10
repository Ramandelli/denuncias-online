import React, { useEffect, useState } from 'react';
import { AlertTriangle, MessageSquare, Edit2 } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Link } from 'react-router-dom';
import { Issue, Comment } from '../types';
import EditIssueForm from '../components/EditIssueForm';

const MyIssues = () => {
  const [denuncias, setDenuncias] = useState<Issue[]>([]);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [comentarios, setComentarios] = useState<Record<string, Comment[]>>({});
  const [novoComentario, setNovoComentario] = useState<Record<string, string>>({});
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'denuncias'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('dataCriacao', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const denunciasData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        if (data.confirmacaoPendente && data.prazoConfirmacao) {
          const deadline = data.prazoConfirmacao.toDate();
          const now = new Date();
          if (now > deadline) {
            updateDoc(doc.ref, {
              confirmacaoPendente: false,
              status: 'resolvido',
              dataAtualizacao: now
            });
          }
        }
        return {
          id: doc.id,
          ...data
        };
      }) as Issue[];
      setDenuncias(denunciasData);

      denunciasData.forEach(denuncia => {
        const commentQuery = query(
          collection(db, 'comentarios'),
          where('denunciaId', '==', denuncia.id)
        );

        onSnapshot(commentQuery, (commentSnapshot) => {
          const comments = commentSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Comment[];

          comments.sort((a, b) => b.dataCriacao.toDate().getTime() - a.dataCriacao.toDate().getTime());

          setComentarios(prev => ({
            ...prev,
            [denuncia.id]: comments
          }));
        });
      });
    });

    return () => unsubscribe();
  }, []);

  const handleAddComment = async (denunciaId: string) => {
    if (!auth.currentUser || !novoComentario[denunciaId]?.trim()) return;

    try {
      await addDoc(collection(db, 'comentarios'), {
        denunciaId,
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Usuário',
        texto: novoComentario[denunciaId],
        dataCriacao: new Date(),
        isAdmin: false
      });

      setNovoComentario(prev => ({
        ...prev,
        [denunciaId]: ''
      }));
    } catch (error) {
      console.error('Erro ao adicionar comentário:', error);
    }
  };

  const handleUserConfirmResolution = async (denuncia: Issue, confirmar: boolean) => {
    try {
      const denunciaRef = doc(db, 'denuncias', denuncia.id);
      if (confirmar) {
        await updateDoc(denunciaRef, { 
          confirmacaoPendente: false,
          status: 'resolvido',
          dataAtualizacao: new Date()
        });
      } else {
        await updateDoc(denunciaRef, { 
          status: denuncia.previousStatus || 'em_andamento',
          confirmacaoPendente: false,
          previousStatus: null,
          dataAtualizacao: new Date()
        });
      }
    } catch (error) {
      console.error('Erro ao atualizar status da denúncia:', error);
    }
  };

  const getRemainingDays = (prazoConfirmacao: any) => {
    if (!prazoConfirmacao) return 0;
    const deadline = prazoConfirmacao.toDate();
    const now = new Date();
    const diffTime = deadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const handleEditIssue = (issue: Issue) => {
    setEditingIssue(issue);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Minhas Denúncias</h1>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Denúncias Recentes</h2>
            <div className="flex space-x-2">
              {['todos', 'aberto', 'em_andamento', 'resolvido'].map(status => (
                <button 
                  key={status}
                  onClick={() => setFiltroStatus(status)}
                  className={`px-3 py-1 text-sm rounded-full ${
                    filtroStatus === status 
                      ? status === 'aberto' ? 'bg-red-200 text-red-800' :
                        status === 'em_andamento' ? 'bg-yellow-200 text-yellow-800' :
                        status === 'resolvido' ? 'bg-green-200 text-green-800' :
                        'bg-gray-200 text-gray-800'
                      : status === 'aberto' ? 'bg-red-100 text-red-700' :
                        status === 'em_andamento' ? 'bg-yellow-100 text-yellow-700' :
                        status === 'resolvido' ? 'bg-green-100 text-green-700' :
                        'bg-gray-100 text-gray-700'
                  } hover:bg-opacity-75`}
                >
                  {status === 'todos' ? 'Todas' : 
                   status === 'aberto' ? 'Em Aberto' :
                   status === 'em_andamento' ? 'Em Andamento' :
                   'Resolvido'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {denuncias.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <AlertTriangle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p>Você ainda não reportou nenhum problema.</p>
            <Link
              to="/report"
              className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Reportar um Problema
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {denuncias
              .filter(d => filtroStatus === 'todos' || d.status === filtroStatus)
              .map((denuncia) => (
                <div key={denuncia.id} className="p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div 
                      className="cursor-pointer flex-grow"
                      onClick={() => setExpandedIssue(expandedIssue === denuncia.id ? null : denuncia.id)}
                    >
                      <div className="flex justify-between items-start">
                        <h3 className="font-medium">{denuncia.titulo}</h3>
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                          {denuncia.categoria.charAt(0).toUpperCase() + denuncia.categoria.slice(1)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{denuncia.descricao}</p>
                      <div className="mt-2 flex flex-wrap gap-2 items-center text-xs text-gray-500">
                        <span className={`px-2 py-1 rounded-full ${
                          denuncia.status === 'aberto' ? 'bg-red-100 text-red-800' :
                          denuncia.status === 'em_andamento' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {denuncia.status === 'aberto' ? 'Em Aberto' :
                           denuncia.status === 'em_andamento' ? 'Em Andamento' :
                           'Resolvido'}
                        </span>
                        <span>
                          Criado em: {new Date(denuncia.dataCriacao.toDate()).toLocaleDateString('pt-BR')}
                        </span>
                        {denuncia.status === 'resolvido' && denuncia.dataAtualizacao && (
                          <span>
                            Resolvido em: {new Date(denuncia.dataAtualizacao.toDate()).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                        {comentarios[denuncia.id]?.length > 0 && (
                          <span className="flex items-center">
                            <MessageSquare className="h-4 w-4 mr-1" />
                            {comentarios[denuncia.id].length}
                          </span>
                        )}
                      </div>
                    </div>
                    {denuncia.status !== 'resolvido' && (
                      <button
                        onClick={() => handleEditIssue(denuncia)}
                        className="ml-4 p-2 text-gray-500 hover:text-blue-600 rounded-full hover:bg-blue-50"
                        title="Editar denúncia"
                      >
                        <Edit2 className="h-5 w-5" />
                      </button>
                    )}
                  </div>

                  {denuncia.status === 'resolvido' && denuncia.confirmacaoPendente && auth.currentUser?.uid === denuncia.userId && (
                    <div className="mt-2 p-4 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm text-gray-700">
                        O administrador marcou sua denúncia como resolvida. 
                        Você tem {getRemainingDays(denuncia.prazoConfirmacao)} dias para confirmar a resolução.
                      </p>
                      <div className="mt-2 flex space-x-2">
                        <button 
                          className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600"
                          onClick={() => handleUserConfirmResolution(denuncia, true)}
                        >
                          Confirmar Resolução
                        </button>
                        <button 
                          className="px-3 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                          onClick={() => handleUserConfirmResolution(denuncia, false)}
                        >
                          Não Foi Resolvido
                        </button>
                      </div>
                    </div>
                  )}

                  {expandedIssue === denuncia.id && (
                    <div className="mt-4 space-y-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-medium text-sm text-gray-700 mb-2">Detalhes</h4>
                        <p className="text-sm text-gray-600">
                          Localização: {denuncia.localizacao.endereco}
                        </p>
                        {denuncia.imageUrl && (
                          <img 
                            src={denuncia.imageUrl} 
                            alt="Imagem da denúncia" 
                            className="mt-2 rounded-lg max-h-48 object-cover"
                          />
                        )}
                        {denuncia.status === 'resolvido' && denuncia.observacao && (
                          <div className="mt-2">
                            <p className="text-sm font-medium text-gray-700">Observações da Resolução:</p>
                            <p className="text-sm text-gray-600">{denuncia.observacao}</p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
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

                        {denuncia.status !== 'resolvido' && (
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              value={novoComentario[denuncia.id] || ''}
                              onChange={(e) => setNovoComentario(prev => ({
                                ...prev,
                                [denuncia.id]: e.target.value
                              }))}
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
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {editingIssue && (
        <EditIssueForm
          issue={editingIssue}
          onClose={() => setEditingIssue(null)}
          onUpdate={() => {
            setEditingIssue(null);
            setExpandedIssue(null);
          }}
        />
      )}
    </div>
  );
};

export default MyIssues;
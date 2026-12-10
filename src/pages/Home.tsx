import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Map, Activity } from 'lucide-react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Issue } from '../types';

const Home = () => {
  // States para denúncias
  const [denunciasAbertas, setDenunciasAbertas] = useState<Issue[]>([]);
  const [denunciasEmAndamento, setDenunciasEmAndamento] = useState<Issue[]>([]);
  const [denunciasResolvidas, setDenunciasResolvidas] = useState<Issue[]>([]);
  
  // aba Ativa pode ser 'aberto', 'em_andamento' ou 'resolvido'
  const [abaAtiva, setAbaAtiva] = useState<'aberto' | 'em_andamento' | 'resolvido'>('aberto');
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);

  // Função para formatar datas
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

  useEffect(() => {
    // Query para denúncias em aberto, ordenando pela data de criação decrescente
    const qAberto = query(
      collection(db, 'denuncias'),
      where('status', '==', 'aberto'),
      orderBy('dataCriacao', 'desc')
    );
    const unsubAberto = onSnapshot(qAberto, (snapshot) => {
      const dados = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Issue[];
      setDenunciasAbertas(dados);
    });

    // Query para denúncias em andamento, ordenando pela data de criação decrescente
    const qEmAndamento = query(
      collection(db, 'denuncias'),
      where('status', '==', 'em_andamento'),
      orderBy('dataCriacao', 'desc')
    );
    const unsubEmAndamento = onSnapshot(qEmAndamento, (snapshot) => {
      const dados = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Issue[];
      setDenunciasEmAndamento(dados);
    });

    // Query para denúncias resolvidas, ordenando pela data de criação decrescente
    const qResolvido = query(
      collection(db, 'denuncias'),
      where('status', '==', 'resolvido'),
      orderBy('dataCriacao', 'desc')
    );
    const unsubResolvido = onSnapshot(qResolvido, (snapshot) => {
      const dados = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Issue[];
      setDenunciasResolvidas(dados);
    });

    return () => {
      unsubAberto();
      unsubEmAndamento();
      unsubResolvido();
    };
  }, []);

  // Escolhe qual array de denúncias exibir conforme a aba ativa
  const denunciasParaExibir =
    abaAtiva === 'aberto'
      ? denunciasAbertas
      : abaAtiva === 'em_andamento'
      ? denunciasEmAndamento
      : denunciasResolvidas;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Cabeçalho e chamada para ação */}
      <div className="text-center py-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Reporte Problemas Urbanos na Sua Cidade
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Ajude a melhorar sua cidade reportando problemas como buracos, lixo ou iluminação pública defeituosa.
        </p>
        <Link
          to="/report"
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
        >
          <AlertTriangle className="h-5 w-5 mr-2" />
          Reportar Problema
        </Link>
      </div>

      {/* Seção de Funcionalidades */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <Map className="h-12 w-12 text-blue-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Localizar Problemas</h3>
          <p className="text-gray-600">
            Marque facilmente a localização exata dos problemas urbanos no mapa.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Reportar Problemas</h3>
          <p className="text-gray-600">
            Envie denúncias detalhadas com fotos e descrições.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <Activity className="h-12 w-12 text-green-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Acompanhar Progresso</h3>
          <p className="text-gray-600">
            Acompanhe o status das suas denúncias até a resolução.
          </p>
        </div>
      </div>

      {/* Seção de Denúncias para usuários não logados */}
      {!auth.currentUser && (
        <div className="bg-white rounded-lg shadow-md p-6 mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4 text-center">
            Denúncias Recentes
          </h2>

          {/* Abas para os status */}
          <div className="flex justify-center space-x-4 mb-6">
            <button
              onClick={() => setAbaAtiva('aberto')}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                abaAtiva === 'aberto' ? 'bg-red-200 text-red-800' : 'bg-red-100 text-red-700'
              }`}
            >
              Em Aberto
            </button>
            <button
              onClick={() => setAbaAtiva('em_andamento')}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                abaAtiva === 'em_andamento' ? 'bg-yellow-200 text-yellow-800' : 'bg-yellow-100 text-yellow-700'
              }`}
            >
              Em Andamento
            </button>
            <button
              onClick={() => setAbaAtiva('resolvido')}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                abaAtiva === 'resolvido' ? 'bg-green-200 text-green-800' : 'bg-green-100 text-green-700'
              }`}
            >
              Resolvidas
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {denunciasParaExibir.map((denuncia) => (
              <div key={denuncia.id} className="border p-4 rounded-lg hover:bg-gray-50 transition">
                <h3 className="text-lg font-semibold text-gray-900">{denuncia.titulo}</h3>
                <p className="text-sm text-gray-600">
                  Categoria: {denuncia.categoria.charAt(0).toUpperCase() + denuncia.categoria.slice(1)}
                </p>
                <p className="text-sm text-gray-600">
                  Localização: {denuncia.localizacao?.endereco || 'Não especificado'}
                </p>
                {/* Exibe sempre a data de criação */}
                <p className="text-sm text-gray-600">
                  Criado em: {formatDate(denuncia.dataCriacao)}
                </p>
                {/* Se a denúncia estiver resolvida, exibe a data da resolução */}
                {denuncia.status === 'resolvido' && denuncia.dataAtualizacao && (
                  <p className="text-sm text-gray-600">
                    Resolvido em: {formatDate(denuncia.dataAtualizacao)}
                  </p>
                )}

                <button
                  onClick={() =>
                    setExpandedIssue(expandedIssue === denuncia.id ? null : denuncia.id)
                  }
                  className="mt-2 text-xs text-blue-600 hover:underline"
                >
                  {expandedIssue === denuncia.id ? 'Ocultar Detalhes' : 'Ver Detalhes'}
                </button>

                {expandedIssue === denuncia.id && (
                  <div className="mt-4 text-sm text-gray-700">
                    {denuncia.descricao && (
                      <p>
                        <strong>Descrição:</strong> {denuncia.descricao}
                      </p>
                    )}
                    {denuncia.imageUrl && (
                      <img
                        src={denuncia.imageUrl}
                        alt="Imagem da denúncia"
                        className="mt-2 rounded-lg max-h-48 object-cover"
                      />
                    )}
                    {denuncia.status === 'resolvido' && denuncia.observacao && (
                      <div className="mt-2">
                        <p className="font-medium">Observações da Resolução:</p>
                        <p>{denuncia.observacao}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;

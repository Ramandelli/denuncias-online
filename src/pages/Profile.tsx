import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { deleteUser, signOut } from 'firebase/auth';
import { User, Settings, AlertTriangle } from 'lucide-react';

const Profile = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<{
    name: string;
    email: string;
    cpf: string;
    createdAt: Date;
  } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!auth.currentUser) {
        navigate('/login');
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          setUserData({
            name: userDoc.data().name,
            email: userDoc.data().email,
            cpf: userDoc.data().cpf,
            createdAt: userDoc.data().createdAt.toDate(),
          });
        }
      } catch (error) {
        console.error('Erro ao buscar dados do usuário:', error);
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleDeleteAccount = async () => {
    if (!auth.currentUser) return;

    setIsDeleting(true);
    try {
      // Delete user document from Firestore
      await deleteDoc(doc(db, 'users', auth.currentUser.uid));
      
      // Delete user from Authentication
      await deleteUser(auth.currentUser);
      
      // Sign out and redirect to home
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Erro ao deletar conta:', error);
      setIsDeleting(false);
      alert('Erro ao deletar conta. Por favor, tente novamente.');
    }
  };

  const formatCPF = (cpf: string) => {
    if (!cpf) return '';
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  if (!userData) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center">
            <User className="h-6 w-6 text-blue-600" />
            <h1 className="ml-2 text-2xl font-bold text-gray-900">Meu Perfil</h1>
          </div>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nome</label>
            <p className="mt-1 text-lg text-gray-900">{userData.name}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <p className="mt-1 text-lg text-gray-900">{userData.email}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">CPF</label>
            <p className="mt-1 text-lg text-gray-900">{formatCPF(userData.cpf)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Membro desde</label>
            <p className="mt-1 text-lg text-gray-900">
              {userData.createdAt.toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="flex items-center text-gray-600">
              <Settings className="h-5 w-5 mr-2" />
              <span>Configurações da Conta</span>
            </div>
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700"
              >
                Deletar Conta
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-700"
                  disabled={isDeleting}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="flex items-center px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
                  disabled={isDeleting}
                >
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  {isDeleting ? 'Deletando...' : 'Confirmar Exclusão'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
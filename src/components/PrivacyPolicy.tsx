import React from 'react';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="prose prose-sm max-w-none">
      <h2 className="text-xl font-bold mb-4">Política de Privacidade</h2>
      
      <p className="mb-4">
        Esta Política de Privacidade descreve como o CianorteAlerta coleta, usa e protege suas informações pessoais.
      </p>

      <h3 className="text-lg font-semibold mb-2">1. Informações que Coletamos</h3>
      <p className="mb-4">
        Coletamos as seguintes informações pessoais:
        <ul className="list-disc pl-5 mb-4">
          <li>Nome completo</li>
          <li>Endereço de e-mail</li>
          <li>CPF (Cadastro de Pessoa Física)</li>
          <li>Número de telefone celular</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">2. Uso do CPF e Telefone</h3>
      <p className="mb-4">
        O CPF é coletado especificamente para:
        <ul className="list-disc pl-5 mb-4">
          <li>Garantir a autenticidade das denúncias</li>
          <li>Prevenir múltiplos cadastros</li>
          <li>Inibir denúncias falsas ou mal-intencionadas</li>
          <li>Responsabilização em caso de uso indevido da plataforma</li>
        </ul>
        O número de telefone é coletado para:
        <ul className="list-disc pl-5 mb-4">
          <li>Enviar notificações sobre alterações de status das denúncias</li>
          <li>Comunicar atualizações importantes sobre suas denúncias</li>
          <li>Contato em caso de necessidade de esclarecimentos adicionais</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">3. Como Usamos suas Informações</h3>
      <p className="mb-4">
        Suas informações pessoais são utilizadas para:
        <ul className="list-disc pl-5 mb-4">
          <li>Criar e gerenciar sua conta</li>
          <li>Processar e acompanhar suas denúncias</li>
          <li>Comunicar atualizações sobre suas denúncias</li>
          <li>Enviar notificações importantes via telefone</li>
          <li>Garantir a segurança e integridade da plataforma</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">4. Proteção de Dados</h3>
      <p className="mb-4">
        Implementamos medidas de segurança para proteger suas informações:
        <ul className="list-disc pl-5 mb-4">
          <li>Criptografia de dados sensíveis</li>
          <li>Acesso restrito a informações pessoais</li>
          <li>Monitoramento regular de segurança</li>
          <li>Backup seguro de dados</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">5. Compartilhamento de Informações</h3>
      <p className="mb-4">
        Suas informações pessoais não são compartilhadas com terceiros, exceto:
        <ul className="list-disc pl-5 mb-4">
          <li>Quando exigido por lei</li>
          <li>Para proteger nossos direitos legais</li>
          <li>Em resposta a solicitações legais de autoridades públicas</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">6. Seus Direitos</h3>
      <p className="mb-4">
        Você tem direito a:
        <ul className="list-disc pl-5 mb-4">
          <li>Acessar seus dados pessoais</li>
          <li>Corrigir dados incorretos</li>
          <li>Solicitar a exclusão de seus dados</li>
          <li>Ser informado sobre o uso de seus dados</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">7. Contato</h3>
      <p className="mb-4">
        Para questões sobre privacidade, entre em contato através dos canais oficiais da Prefeitura Municipal de Cianorte.
      </p>
    </div>
  );
};

export default PrivacyPolicy;
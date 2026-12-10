import React from 'react';

const TermsConsent: React.FC = () => {
  return (
    <div className="prose prose-sm max-w-none">
      <h2 className="text-xl font-bold mb-4">Termos de Consentimento</h2>
      
      <p className="mb-4">
        Ao criar uma conta no CianorteAlerta, você concorda com a coleta e uso de suas informações pessoais conforme descrito neste termo de consentimento.
      </p>

      <h3 className="text-lg font-semibold mb-2">1. Coleta de Dados Pessoais</h3>
      <p className="mb-4">
        Você autoriza expressamente a coleta e processamento dos seguintes dados:
        <ul className="list-disc pl-5 mb-4">
          <li>Nome completo</li>
          <li>Endereço de e-mail</li>
          <li>CPF (Cadastro de Pessoa Física)</li>
          <li>Número de telefone celular</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">2. Finalidade do Uso dos Dados</h3>
      <p className="mb-4">
        Você reconhece que seus dados serão utilizados para:
        <ul className="list-disc pl-5 mb-4">
          <li>Garantir a unicidade do seu cadastro através do CPF</li>
          <li>Prevenir fraudes e uso indevido da plataforma</li>
          <li>Assegurar a autenticidade das denúncias realizadas</li>
          <li>Possibilitar sua identificação em caso de necessidade legal</li>
          <li>Enviar notificações importantes sobre suas denúncias via telefone</li>
          <li>Manter você informado sobre atualizações de status das denúncias</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">3. Responsabilidades</h3>
      <p className="mb-4">
        Ao aceitar estes termos, você:
        <ul className="list-disc pl-5 mb-4">
          <li>Confirma que as informações fornecidas são verdadeiras</li>
          <li>Compromete-se a não realizar denúncias falsas ou mal-intencionadas</li>
          <li>Aceita ser responsabilizado pelo uso indevido da plataforma</li>
          <li>Concorda em receber notificações via telefone sobre suas denúncias</li>
          <li>Concorda com a Política de Privacidade do CianorteAlerta</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">4. Proteção de Dados</h3>
      <p className="mb-4">
        Você está ciente que:
        <ul className="list-disc pl-5 mb-4">
          <li>Seus dados serão armazenados de forma segura</li>
          <li>O acesso às suas informações é restrito e controlado</li>
          <li>Seus dados não serão compartilhados com terceiros sem sua autorização</li>
          <li>Você pode solicitar acesso, correção ou exclusão de seus dados</li>
          <li>Seu número de telefone será usado exclusivamente para comunicações relacionadas às suas denúncias</li>
        </ul>
      </p>

      <h3 className="text-lg font-semibold mb-2">5. Declaração de Consentimento</h3>
      <p className="mb-4">
        Ao marcar a caixa de aceitação, você declara que:
        <ul className="list-disc pl-5 mb-4">
          <li>Leu e compreendeu estes termos de consentimento</li>
          <li>Concorda voluntariamente com a coleta e uso de seus dados</li>
          <li>Está ciente de seus direitos e responsabilidades</li>
          <li>Aceita as condições estabelecidas na Política de Privacidade</li>
          <li>Autoriza o recebimento de notificações via telefone celular</li>
        </ul>
      </p>
    </div>
  );
};

export default TermsConsent;
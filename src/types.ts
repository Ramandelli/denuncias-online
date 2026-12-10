export type IssueStatus = 'aberto' | 'em_andamento' | 'resolvido';

export type IssueCategory = 
  | 'buraco'
  | 'lixo'
  | 'iluminacao'
  | 'vazamento'
  | 'outro';

export interface Issue {
  id: string;
  titulo: string;
  descricao: string;
  categoria: IssueCategory;
  status: IssueStatus;
  localizacao: {
    latitude: number;
    longitude: number;
    endereco: string;
  };
  imageUrl?: string;
  dataCriacao: Date;
  dataAtualizacao: Date;
  userId: string;
  userName?: string;
  userCpf?: string;
  observacoes?: string[];
  visualizado: boolean;
  confirmacaoPendente?: boolean;
  prazoConfirmacao?: Date;
  previousStatus?: IssueStatus;
}

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  notificacoesLidas: string[];
}

export interface Comment {
  id: string;
  denunciaId: string;
  userId: string;
  userName: string;
  texto: string;
  dataCriacao: Date;
  isAdmin: boolean;
}

export interface DashboardStats {
  total: number;
  abertas: number;
  emAndamento: number;
  resolvidas: number;
  porCategoria: Record<IssueCategory, number>;
  tempoMedioResolucao: number;
}
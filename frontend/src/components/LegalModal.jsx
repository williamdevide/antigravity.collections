import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, FileText, Mail } from 'lucide-react';

export default function LegalModal({ isOpen, onClose, initialTab = 'privacy' }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            {tab === 'privacy' ? (
              <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />
            ) : (
              <FileText className="w-5 h-5 text-[var(--accent)]" />
            )}
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {tab === 'privacy' ? 'Política de Privacidade (LGPD)' : 'Termos de Uso'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`min-h-[40px] px-4 text-xs font-bold border-b-2 transition ${
              tab === 'privacy'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Privacidade &amp; LGPD
          </button>
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`min-h-[40px] px-4 text-xs font-bold border-b-2 transition ${
              tab === 'terms'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Termos de Uso
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          {tab === 'privacy' ? (
            <>
              <p className="text-[var(--text-primary)] font-semibold">
                Última atualização: v2.0.0 — Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
              </p>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">1. Controlador e Contato</h3>
                <p>
                  O <strong>HQ Collections</strong> é mantido pela <strong>Milkfed Devs &amp;&amp; Reqs Lords</strong> (responsável: Prof. William Devidé Komel).
                  Canal para dúvidas e solicitações LGPD: <span className="font-mono text-[var(--accent)]">williamdevide@gmail.com</span>.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">2. Dados Coletados e Finalidade</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Conta (e-mail, nome e foto Google opcional):</strong> autenticação, isolamento multi-tenant e sincronização em nuvem.</li>
                  <li><strong>Dados da coleção (títulos, edições, status, sinopses, ISBNs, capas e preferências):</strong> exclusivamente para prestar o serviço de organização pessoal.</li>
                  <li><strong>Câmera (scanner de código de barras):</strong> processada <em>localmente</em> no navegador; nenhuma imagem ou vídeo é gravado ou enviado aos servidores.</li>
                  <li><strong>Microfone (entrada por voz):</strong> utilizado sob demanda via Web Speech API do navegador para converter sua fala em texto e preencher HQs.</li>
                </ul>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">3. Armazenamento e Isolamento</h3>
                <p>
                  Seus dados pessoais são armazenados no Google Firebase (Auth/Firestore) sob regras estritas de isolamento por conta
                  (<span className="font-mono">request.auth.uid == userId</span>). Nenhum outro usuário tem acesso à sua coleção privada.
                  Capas e metadados públicos contribuídos ao catálogo compartilhado não contêm seus dados pessoais.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">4. Seus Direitos (Art. 18 da LGPD)</h3>
                <p>
                  Você pode, diretamente em <strong>Meu Perfil</strong>, (a) corrigir seus dados, (b) <strong>exportar toda a sua coleção</strong> em JSON ou CSV (portabilidade),
                  (c) zerar o catálogo ou (d) <strong>excluir permanentemente sua conta</strong> e todos os dados associados.
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="text-[var(--text-primary)] font-semibold">
                Ao criar uma conta ou usar o HQ Collections, você concorda com os termos abaixo.
              </p>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">1. Objeto do Serviço</h3>
                <p>
                  O HQ Collections é uma plataforma digital para catalogação, consulta e organização pessoal de coleções de histórias em quadrinhos, mangás, encadernados e boxes.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">2. Propriedade Intelectual e Capas</h3>
                <p>
                  As capas, marcas e sinopses de obras pertencem às respectivas editoras e detentores de direitos autorais, exibidas exclusivamente para fins de catalogação pessoal, identificação visual e referência bibliográfica.
                  Caso identifique uso indevido de imagem ou texto, solicite remoção imediata pelo e-mail abaixo.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">3. Responsabilidade da Conta</h3>
                <p>
                  Você é responsável pela confidencialidade das suas credenciais e pelo conteúdo pessoal (imagens/anotações) que decidir anexar à sua coleção privada.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[var(--text-primary)]">4. Remoção de Conteúdo / Contato</h3>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="font-mono text-[var(--text-primary)]">williamdevide@gmail.com</span>
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}

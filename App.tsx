
import React, { useState, useEffect, useCallback } from 'react';
import { 
  TrendingUp, Search, Calculator, Globe, Bitcoin, 
  ArrowRight, ChevronDown, Calendar, DollarSign, 
  ExternalLink, RefreshCcw, Save, LogOut, User as UserIcon, 
  History as HistoryIcon, Edit2, TrendingDown, Minus
} from 'lucide-react';
import Logo from './components/Logo';
import IndicatorCard from './components/IndicatorCard';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import UserHistory from './components/UserHistory';
import { getMarketData, getHistoricalIndicators, getExchangeRates, getCryptoRates } from './services/geminiService';
import { MarketIndicator, Currency, CryptoAsset, HistoricalData, SimulationResult, User, SavedSimulation, SavedSearch } from './types';

const App: React.FC = () => {
  // Estados de Dados
  const [indicators, setIndicators] = useState<MarketIndicator[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [cryptos, setCryptos] = useState<CryptoAsset[]>([]);
  const [loading, setLoading] = useState({ indicators: true, exchanges: true, cryptos: true });
  
  // Selecionados
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoAsset | null>(null);

  // Usuário e Persistência
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  // Pesquisa Histórica
  const [histParams, setHistParams] = useState({ month: '01', year: '2024' });
  const [histData, setHistData] = useState<HistoricalData | null>(null);
  const [histLoading, setHistLoading] = useState(false);

  // Simulador
  const [simParams, setSimParams] = useState({ grossRate: 13.75, months: 12, ipca: 4.5 });
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);

  const scrollToSection = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  // Carregar dados iniciais (Mock/DB Local)
  useEffect(() => {
    const savedUser = localStorage.getItem('ai_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setSavedSimulations(JSON.parse(localStorage.getItem(`ai_sims_${parsedUser.id}`) || '[]'));
      setSavedSearches(JSON.parse(localStorage.getItem(`ai_searches_${parsedUser.id}`) || '[]'));
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading({ indicators: true, exchanges: true, cryptos: true });

    const [market, exchanges, crypto] = await Promise.all([
      getMarketData(), getExchangeRates(), getCryptoRates()
    ]);

    if (market.length > 0) {
      setIndicators(market);
      const ipcaItem = market.find(i => i.name.toLowerCase().includes('ipca'));
      if (ipcaItem) {
        const val = parseFloat(ipcaItem.value.replace(/[^\d.,]/g, '').replace(',', '.'));
        if (!isNaN(val)) setSimParams(prev => ({ ...prev, ipca: val }));
      }
    }
    
    if (exchanges.length > 0) {
      setCurrencies(exchanges);
      setSelectedCurrency(exchanges[0]);
    }

    if (crypto.length > 0) {
      setCryptos(crypto);
      setSelectedCrypto(crypto[0]);
    }

    setLoading({ indicators: false, exchanges: false, cryptos: false });
  }, []);

  useEffect(() => { fetchAllData(); }, [fetchAllData]);

  // Cálculo do Simulador
  useEffect(() => {
    let irRate = 0.225;
    const days = simParams.months * 30;
    if (days > 720) irRate = 0.15;
    else if (days > 360) irRate = 0.175;
    else if (days > 180) irRate = 0.20;

    const netRate = simParams.grossRate * (1 - irRate);
    const realNetRate = ((1 + (netRate / 100)) / (1 + (simParams.ipca / 100)) - 1) * 100;

    setSimulation({
      grossRate: simParams.grossRate,
      netRate,
      realNetRate,
      taxAmount: simParams.grossRate - netRate,
      taxRate: irRate * 100,
      periodMonths: simParams.months,
      inflationRef: simParams.ipca
    });
  }, [simParams]);

  const handleSearchHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    setHistLoading(true);
    const data = await getHistoricalIndicators(histParams.month, histParams.year);
    if (data) {
      setHistData(data);
      if (user) {
        const newSearch: SavedSearch = {
          id: Math.random().toString(36).substr(2, 9),
          ...histParams, data, timestamp: Date.now()
        };
        const updated = [newSearch, ...savedSearches].slice(0, 10);
        setSavedSearches(updated);
        localStorage.setItem(`ai_searches_${user.id}`, JSON.stringify(updated));
      }
    }
    setHistLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('ai_user');
    setUser(null);
    setSavedSimulations([]);
    setSavedSearches([]);
  };

  return (
    <div className="min-h-screen pb-24">
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onAuthSuccess={(u) => {
        setUser(u);
        localStorage.setItem('ai_user', JSON.stringify(u));
        setSavedSimulations(JSON.parse(localStorage.getItem(`ai_sims_${u.id}`) || '[]'));
        setSavedSearches(JSON.parse(localStorage.getItem(`ai_searches_${u.id}`) || '[]'));
      }} />
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} user={user} onUpdate={u => setUser(u)} />

      {/* Navbar Otimizada */}
      <nav className="sticky top-0 z-[60] liquid-glass border-b border-white/5 py-5 px-8 md:px-16 flex justify-between items-center">
        <Logo />
        <div className="hidden lg:flex gap-10 text-[13px] font-semibold tracking-wide uppercase opacity-70">
          <a href="#dashboard" onClick={e => scrollToSection(e, 'dashboard')} className="hover:opacity-100 hover:text-white transition-all">Painel</a>
          <a href="#history" onClick={e => scrollToSection(e, 'history')} className="hover:opacity-100 hover:text-white transition-all">Histórico</a>
          <a href="#simulator" onClick={e => scrollToSection(e, 'simulator')} className="hover:opacity-100 hover:text-white transition-all">Simulador</a>
        </div>
        
        <div className="flex items-center gap-6">
          <button onClick={fetchAllData} className="p-2.5 rounded-full hover:bg-white/5 transition-all opacity-40 hover:opacity-100">
            <RefreshCcw size={18} className={loading.indicators ? 'animate-spin' : ''} />
          </button>
          {user ? (
            <div className="relative group/profile cursor-pointer">
              <div className="flex items-center gap-3 liquid-glass px-4 py-2 rounded-full border border-white/10">
                <div className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center font-bold text-xs uppercase">
                  {user.name.charAt(0)}
                </div>
                <span className="text-sm font-bold hidden sm:block">{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} className="opacity-40" />
              </div>
              <div className="absolute right-0 top-full mt-2 w-60 opacity-0 group-hover/profile:opacity-100 pointer-events-none group-hover/profile:pointer-events-auto transition-all duration-300">
                <div className="liquid-glass rounded-2xl p-3 border border-white/10 shadow-2xl overflow-hidden">
                  <button onClick={() => setIsProfileModalOpen(true)} className="w-full flex items-center gap-3 px-4 py-3 text-xs hover:bg-white/5 rounded-xl transition-all"><UserIcon size={14}/> Meu Perfil</button>
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-xs text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"><LogOut size={14}/> Sair</button>
                </div>
              </div>
            </div>
          ) : (
            <button onClick={() => setIsAuthModalOpen(true)} className="bg-white text-black px-7 py-3 rounded-full text-xs font-black uppercase tracking-widest hover:scale-105 transition-all active:scale-95">Acessar</button>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-8 pt-16">
        {/* Dashboard Section */}
        <section id="dashboard" className="mb-24 scroll-mt-32">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-10 h-10 liquid-glass rounded-xl flex items-center justify-center">
              <TrendingUp size={20} className="text-white/60" />
            </div>
            <div>
              <h2 className="text-3xl font-montserrat font-black tracking-tighter uppercase">Dashboard Financeiro</h2>
              <p className="text-xs text-white/30 font-bold uppercase tracking-widest">Indicadores em tempo real</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {loading.indicators ? [1,2,3].map(i => <div key={i} className="h-40 liquid-glass rounded-3xl animate-pulse"/>) : (
              indicators.map((ind, idx) => <IndicatorCard key={idx} indicator={ind} />)
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="liquid-glass p-10 rounded-[2.5rem] relative group">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-sm font-black uppercase tracking-widest text-white/40 flex items-center gap-2"><Globe size={16}/> Câmbio Comercial</h3>
                <div className="relative group/curr">
                  <button className="flex items-center gap-2 text-[10px] font-bold bg-white/5 border border-white/10 px-4 py-2 rounded-full uppercase">
                    {selectedCurrency?.code || 'USD'} <ChevronDown size={12}/>
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-48 opacity-0 group-hover/curr:opacity-100 transition-all z-20">
                    <div className="liquid-glass rounded-xl border border-white/10 overflow-hidden">
                      {currencies.map(c => (
                        <button key={c.code} onClick={() => setSelectedCurrency(c)} className="w-full text-left px-5 py-3 text-[11px] hover:bg-white/10 transition-colors uppercase font-bold">{c.code} - {c.name}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-7xl font-montserrat font-black tracking-tighter mb-2">R$ {selectedCurrency?.price.toFixed(3)}</span>
                <p className="text-xs font-bold text-white/20 uppercase tracking-widest">Base 1 {selectedCurrency?.code}</p>
              </div>
            </div>

            <div className="liquid-glass p-10 rounded-[2.5rem] relative group">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-sm font-black uppercase tracking-widest text-white/40 flex items-center gap-2"><Bitcoin size={16}/> Criptoativos</h3>
                <div className="relative group/crypto">
                  <button className="flex items-center gap-2 text-[10px] font-bold bg-white/5 border border-white/10 px-4 py-2 rounded-full uppercase">
                    {selectedCrypto?.symbol || 'BTC'} <ChevronDown size={12}/>
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-48 opacity-0 group-hover/crypto:opacity-100 transition-all z-20">
                    <div className="liquid-glass rounded-xl border border-white/10 overflow-hidden">
                      {cryptos.map(c => (
                        <button key={c.id} onClick={() => setSelectedCrypto(c)} className="w-full text-left px-5 py-3 text-[11px] hover:bg-white/10 transition-colors uppercase font-bold">{c.name}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-6xl font-montserrat font-black tracking-tighter mb-2">$ {selectedCrypto?.price.toLocaleString('en-US')}</span>
                <span className={`text-sm font-black ${selectedCrypto && selectedCrypto.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {selectedCrypto && selectedCrypto.change24h >= 0 ? '+' : ''}{selectedCrypto?.change24h}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Historical Search */}
        <section id="history" className="mb-24 scroll-mt-32">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-10 h-10 liquid-glass rounded-xl flex items-center justify-center">
              <Search size={20} className="text-white/60" />
            </div>
            <h2 className="text-3xl font-montserrat font-black tracking-tighter uppercase">Consulta Histórica</h2>
          </div>

          <div className="liquid-glass p-10 rounded-[2.5rem]">
            <form onSubmit={handleSearchHistory} className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
              <div className="md:col-span-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 block">Mês Referência</label>
                <select 
                  value={histParams.month} 
                  onChange={e => setHistParams(p => ({...p, month: e.target.value}))}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-white/30 transition-all appearance-none cursor-pointer"
                >
                  {['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => <option key={m} value={m} className="bg-black">{m}</option>)}
                </select>
              </div>
              <div className="md:col-span-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 block">Ano</label>
                <input 
                  type="number" 
                  value={histParams.year} 
                  onChange={e => setHistParams(p => ({...p, year: e.target.value}))}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-white/30 transition-all"
                />
              </div>
              <div className="md:col-span-2">
                <button 
                  disabled={histLoading} 
                  className="w-full bg-white text-black h-[58px] rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] hover:bg-gray-200 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {histLoading ? <RefreshCcw size={16} className="animate-spin" /> : <><Search size={18}/> Pesquisar</>}
                </button>
              </div>
            </form>

            {histData && (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 animate-in fade-in slide-in-from-top-5">
                {[
                  { label: 'IPCA', val: histData.ipca },
                  { label: 'SELIC', val: histData.selic },
                  { label: 'CDI', val: histData.cdi }
                ].map(item => (
                  <div key={item.label} className="bg-white/5 border border-white/5 p-8 rounded-3xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-2">{item.label}</p>
                    <p className="text-4xl font-montserrat font-black">{item.val}%</p>
                  </div>
                ))}
                {histData.sources && (
                  <div className="col-span-full pt-6 flex flex-wrap gap-2 border-t border-white/5">
                    {histData.sources.map((s, i) => (
                      <a key={i} href={s.uri} target="_blank" className="text-[10px] font-bold text-white/40 hover:text-white px-3 py-1.5 bg-white/5 rounded-full transition-all flex items-center gap-2">
                        <ExternalLink size={10}/> {s.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Simulator Section */}
        <section id="simulator" className="mb-24 scroll-mt-32">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-10 h-10 liquid-glass rounded-xl flex items-center justify-center">
              <Calculator size={20} className="text-white/60" />
            </div>
            <h2 className="text-3xl font-montserrat font-black tracking-tighter uppercase">Simulador de Rentabilidade</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-1 space-y-6">
              <div className="liquid-glass p-10 rounded-[2.5rem] border-l-8 border-l-white">
                <div className="mb-8">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 block">Taxa Bruta (% a.a.)</label>
                  <input 
                    type="number" step="0.1" 
                    value={simParams.grossRate} 
                    onChange={e => setSimParams(p => ({...p, grossRate: parseFloat(e.target.value) || 0}))}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-4xl font-montserrat font-black outline-none focus:border-white/30"
                  />
                </div>
                <div className="mb-8">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 block">Meses: {simParams.months}</label>
                  <input 
                    type="range" min="1" max="60" 
                    value={simParams.months} 
                    onChange={e => setSimParams(p => ({...p, months: parseInt(e.target.value)}))}
                    className="w-full accent-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/30 mb-3 block">Projeção Inflação (% a.a.)</label>
                  <input 
                    type="number" step="0.1" 
                    value={simParams.ipca} 
                    onChange={e => setSimParams(p => ({...p, ipca: parseFloat(e.target.value) || 0}))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-lg font-bold font-montserrat"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="liquid-glass p-10 rounded-[3rem] flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-white/30 mb-2">Taxa Líquida (Pós IR)</p>
                  <h4 className="text-6xl font-montserrat font-black">{simulation?.netRate.toFixed(2)}% <span className="text-xl opacity-20">a.a.</span></h4>
                </div>
                <p className="text-[10px] font-bold text-white/20 uppercase mt-10 pt-6 border-t border-white/5 italic">
                  Alíquota estimada de {simulation?.taxRate.toFixed(1)}% de IR.
                </p>
              </div>

              <div className="bg-white text-black p-10 rounded-[3rem] flex flex-col justify-between shadow-[0_20px_60px_-15px_rgba(255,255,255,0.1)]">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-40 mb-2">Ganho Real (Poder Compra)</p>
                  <h4 className="text-7xl font-montserrat font-black tracking-tighter">{simulation?.realNetRate.toFixed(2)}%</h4>
                </div>
                <p className="text-[10px] font-black uppercase opacity-40 mt-10 pt-6 border-t border-black/10">Rentabilidade acima da inflação.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Historico no Perfil */}
        {user && (
          <section id="profile" className="mb-24 pt-16 border-t border-white/5">
            <div className="flex items-center gap-4 mb-10">
              <HistoryIcon size={24} className="text-white/60" />
              <h2 className="text-3xl font-montserrat font-black tracking-tighter uppercase">Minha Atividade</h2>
            </div>
            <UserHistory simulations={savedSimulations} searches={savedSearches} onDeleteSim={id => setSavedSimulations(s => s.filter(x => x.id !== id))} onDeleteSearch={id => setSavedSearches(s => s.filter(x => x.id !== id))} />
          </section>
        )}
      </main>

      <footer className="mt-40 py-20 border-t border-white/5 text-center opacity-30">
        <Logo className="mx-auto mb-6 grayscale scale-75" />
        <p className="text-[10px] font-black uppercase tracking-[0.3em]">Hub Aspirante Investidor &copy; 2024</p>
      </footer>
    </div>
  );
};

export default App;

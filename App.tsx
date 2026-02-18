
import React, { useState, useEffect, useCallback } from 'react';
import { 
  TrendingUp, 
  Search, 
  Calculator, 
  Globe, 
  Bitcoin, 
  ArrowRight,
  ChevronDown,
  Info,
  Calendar,
  DollarSign,
  ExternalLink,
  RefreshCcw,
  Save,
  LogOut,
  User as UserIcon,
  History as HistoryIcon,
  Edit2
} from 'lucide-react';
import Logo from './components/Logo';
import IndicatorCard from './components/IndicatorCard';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import UserHistory from './components/UserHistory';
import { getMarketData, getHistoricalIndicators, getExchangeRates, getCryptoRates } from './services/geminiService';
import { MarketIndicator, Currency, CryptoAsset, HistoricalData, SimulationResult, User, SavedSimulation, SavedSearch } from './types';

const App: React.FC = () => {
  // Market Data States
  const [indicators, setIndicators] = useState<MarketIndicator[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [cryptos, setCryptos] = useState<CryptoAsset[]>([]);
  const [loadingIndicators, setLoadingIndicators] = useState(true);
  const [loadingExchanges, setLoadingExchanges] = useState(true);
  const [loadingCryptos, setLoadingCryptos] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoAsset | null>(null);

  // Auth & Database States
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  // Historical Search State
  const [histMonth, setHistMonth] = useState('01');
  const [histYear, setHistYear] = useState('2024');
  const [histData, setHistData] = useState<HistoricalData | null>(null);
  const [histLoading, setHistLoading] = useState(false);

  // Simulator State
  const [grossRate, setGrossRate] = useState<number>(15);
  const [periodMonths, setPeriodMonths] = useState<number>(12);
  const [customIPCA, setCustomIPCA] = useState<number>(4.5);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);

  // Smooth Scroll Helper
  const scrollToSection = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Load Data from "Database" (LocalStorage)
  useEffect(() => {
    const savedUser = localStorage.getItem('ai_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      
      const sims = localStorage.getItem(`ai_sims_${parsedUser.id}`);
      const searches = localStorage.getItem(`ai_searches_${parsedUser.id}`);
      if (sims) setSavedSimulations(JSON.parse(sims));
      if (searches) setSavedSearches(JSON.parse(searches));
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoadingIndicators(true);
    setLoadingExchanges(true);
    setLoadingCryptos(true);

    const [market, exchanges, crypto] = await Promise.all([
      getMarketData(),
      getExchangeRates(),
      getCryptoRates()
    ]);

    if (market.length > 0) {
      setIndicators(market);
      const ipcaItem = market.find(i => i.name.toLowerCase().includes('ipca'));
      if (ipcaItem) {
        const val = parseFloat(ipcaItem.value.replace(/[^\d.,]/g, '').replace(',', '.'));
        if (!isNaN(val)) setCustomIPCA(val);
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

    setLoadingIndicators(false);
    setLoadingExchanges(false);
    setLoadingCryptos(false);
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleSearchHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    setHistLoading(true);
    const data = await getHistoricalIndicators(histMonth, histYear);
    setHistData(data);
    
    if (data && user) {
      saveSearchToHistory(data);
    }
    setHistLoading(false);
  };

  const saveSearchToHistory = (data: HistoricalData) => {
    const newSearch: SavedSearch = {
      id: Math.random().toString(36).substr(2, 9),
      month: histMonth,
      year: histYear,
      data: data,
      timestamp: Date.now()
    };
    const updated = [newSearch, ...savedSearches].slice(0, 10);
    setSavedSearches(updated);
    if (user) localStorage.setItem(`ai_searches_${user.id}`, JSON.stringify(updated));
  };

  const calculateSimulation = useCallback(() => {
    let irRate = 0.225;
    const days = periodMonths * 30;
    if (days > 720) irRate = 0.15;
    else if (days > 360) irRate = 0.175;
    else if (days > 180) irRate = 0.20;

    const netRate = grossRate * (1 - irRate);
    const realNetRate = ((1 + (netRate / 100)) / (1 + (customIPCA / 100)) - 1) * 100;

    setSimulation({
      grossRate,
      netRate,
      realNetRate,
      taxAmount: grossRate - netRate,
      taxRate: irRate * 100,
      periodMonths,
      inflationRef: customIPCA
    });
  }, [grossRate, periodMonths, customIPCA]);

  useEffect(() => {
    calculateSimulation();
  }, [calculateSimulation]);

  const handleSaveSimulation = () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!simulation) return;

    const newSim: SavedSimulation = {
      ...simulation,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now()
    };
    const updated = [newSim, ...savedSimulations].slice(0, 10);
    setSavedSimulations(updated);
    localStorage.setItem(`ai_sims_${user.id}`, JSON.stringify(updated));
  };

  const handleAuthSuccess = (userData: User) => {
    setUser(userData);
    localStorage.setItem('ai_user', JSON.stringify(userData));
    // Load data for this user
    const sims = localStorage.getItem(`ai_sims_${userData.id}`);
    const searches = localStorage.getItem(`ai_searches_${userData.id}`);
    setSavedSimulations(sims ? JSON.parse(sims) : []);
    setSavedSearches(searches ? JSON.parse(searches) : []);
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('ai_user', JSON.stringify(updatedUser));
  };

  const handleLogout = () => {
    localStorage.removeItem('ai_user');
    setUser(null);
    setSavedSimulations([]);
    setSavedSearches([]);
  };

  return (
    <div className="min-h-screen bg-[#0f1115] text-gray-100 pb-20 selection:bg-white selection:text-black">
      {/* Auth & Profile Modals */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        onAuthSuccess={handleAuthSuccess}
      />
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        user={user}
        onUpdate={handleUpdateUser}
      />

      {/* Header */}
      <nav className="sticky top-0 z-50 glass border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center">
        <Logo />
        <div className="hidden md:flex gap-8 text-sm font-medium">
          <a href="#dashboard" onClick={(e) => scrollToSection(e, 'dashboard')} className="hover:text-white transition-colors">Dashboard</a>
          <a href="#history" onClick={(e) => scrollToSection(e, 'history')} className="hover:text-white transition-colors">Histórico</a>
          <a href="#simulator" onClick={(e) => scrollToSection(e, 'simulator')} className="hover:text-white transition-colors">Simulador</a>
          {user && <a href="#profile" onClick={(e) => scrollToSection(e, 'profile')} className="hover:text-white transition-colors">Meu Perfil</a>}
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchAllData}
            className="p-2 hover:bg-white/5 rounded-full transition-colors opacity-60 hover:opacity-100"
            title="Atualizar dados do mercado"
          >
            <RefreshCcw size={18} className={loadingIndicators ? 'animate-spin' : ''} />
          </button>
          
          {user ? (
            <div className="relative group/user py-2">
              <button className="flex items-center gap-3 bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10 transition-all">
                <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center font-bold text-[10px]">
                  {user.name.charAt(0)}
                </div>
                <span className="text-sm font-medium hidden sm:inline">{user.name}</span>
                <ChevronDown size={14} className="opacity-40" />
              </button>
              {/* Dropdown Container */}
              <div className="absolute right-0 top-full pt-1 w-56 opacity-0 pointer-events-none group-hover/user:opacity-100 group-hover/user:pointer-events-auto transition-all transform translate-y-1 group-hover/user:translate-y-0 z-50">
                <div className="glass border border-white/10 rounded-2xl p-2 shadow-2xl">
                  <div className="px-4 py-2 mb-2 border-b border-white/5">
                    <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Acesso Logado</p>
                    <p className="text-xs font-medium text-white truncate">{user.email}</p>
                  </div>
                  <button 
                    onClick={(e) => { 
                      scrollToSection(e, 'profile');
                    }} 
                    className="w-full flex items-center gap-3 px-4 py-3 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                  >
                    <UserIcon size={14} /> Histórico no Perfil
                  </button>
                  <button 
                    onClick={() => setIsProfileModalOpen(true)} 
                    className="w-full flex items-center gap-3 px-4 py-3 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                  >
                    <Edit2 size={14} /> Editar Meus Dados
                  </button>
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-xs text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all">
                    <LogOut size={14} /> Sair do Sistema
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => setIsAuthModalOpen(true)}
              className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-bold hover:bg-gray-200 transition-all flex items-center gap-2"
            >
              Entrar <ArrowRight size={16} />
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-12">
        {/* Section 1: Dashboard & Market Info */}
        <section id="dashboard" className="mb-20 scroll-mt-28">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <TrendingUp className="text-gray-400" />
              <h2 className="text-2xl font-montserrat font-bold">Panorama de Mercado</h2>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {loadingIndicators ? (
              [1, 2, 3].map(i => <IndicatorCard key={i} indicator={{} as any} loading />)
            ) : (
              indicators.map((ind, idx) => (
                <IndicatorCard key={idx} indicator={ind} />
              ))
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Câmbio */}
            <div className="glass p-8 rounded-3xl relative overflow-hidden group">
              <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter">
                    <Globe className="text-gray-400" size={20} /> Câmbio
                  </h3>
                  {currencies.length > 0 && (
                    <div className="relative group/menu py-1">
                      <button className="flex items-center gap-2 text-xs bg-white/5 px-3 py-1 rounded-full border border-white/10 hover:border-white/20 transition-all">
                        {selectedCurrency?.code || 'USD'} <ChevronDown size={14} />
                      </button>
                      <div className="absolute right-0 top-full pt-1 w-48 opacity-0 group-hover/menu:opacity-100 pointer-events-none group-hover/menu:pointer-events-auto transition-all transform translate-y-1 group-hover/menu:translate-y-0 z-20 shadow-2xl">
                        <div className="glass rounded-xl border border-white/10 overflow-hidden">
                          {currencies.map(c => (
                            <button key={c.code} onClick={() => setSelectedCurrency(c)} className="w-full px-4 py-2 text-left text-xs hover:bg-white/10 transition-colors">
                              {c.code} - {c.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col">
                  {loadingExchanges ? (
                    <div className="h-12 w-48 bg-white/10 animate-pulse rounded"></div>
                  ) : (
                    <>
                      <span className="text-5xl font-black font-montserrat mb-2">
                        R$ {selectedCurrency?.price.toFixed(3)}
                      </span>
                      <p className="text-gray-400 text-sm">Cotação para 1 {selectedCurrency?.code}</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Cripto */}
            <div className="glass p-8 rounded-3xl relative overflow-hidden group">
              <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter">
                    <Bitcoin className="text-gray-400" size={20} /> Criptoativos
                  </h3>
                  {cryptos.length > 0 && (
                    <div className="relative group/menu py-1">
                      <button className="flex items-center gap-2 text-xs bg-white/5 px-3 py-1 rounded-full border border-white/10 hover:border-white/20 transition-all">
                        {selectedCrypto?.symbol || 'BTC'} <ChevronDown size={14} />
                      </button>
                      <div className="absolute right-0 top-full pt-1 w-48 opacity-0 group-hover/menu:opacity-100 pointer-events-none group-hover/menu:pointer-events-auto transition-all transform translate-y-1 group-hover/menu:translate-y-0 z-20 shadow-2xl">
                        <div className="glass rounded-xl border border-white/10 overflow-hidden">
                          {cryptos.map(c => (
                            <button key={c.id} onClick={() => setSelectedCrypto(c)} className="w-full px-4 py-2 text-left text-xs hover:bg-white/10 transition-colors">
                              {c.name} ({c.symbol})
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col">
                  {loadingCryptos ? (
                    <div className="h-12 w-48 bg-white/10 animate-pulse rounded"></div>
                  ) : (
                    <div className="flex items-baseline gap-3">
                      <span className="text-5xl font-black font-montserrat mb-2">
                        $ {selectedCrypto?.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className={`text-sm font-bold ${selectedCrypto && selectedCrypto.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {selectedCrypto && selectedCrypto.change24h >= 0 ? '+' : ''}{selectedCrypto?.change24h}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Historical Search */}
        <section id="history" className="mb-20 scroll-mt-28">
          <div className="flex items-center gap-3 mb-8">
            <Search className="text-gray-400" />
            <h2 className="text-2xl font-montserrat font-bold">Consulta Histórica</h2>
          </div>
          
          <div className="glass p-8 rounded-3xl">
            <form onSubmit={handleSearchHistory} className="flex flex-col md:flex-row gap-4 mb-8">
              <div className="flex-1">
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-2 px-1">Mês</label>
                <select value={histMonth} onChange={(e) => setHistMonth(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-white/30 transition-all text-sm">
                  {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, i) => (
                    <option key={m} value={(i+1).toString().padStart(2, '0')} className="bg-[#1a1c23]">{m}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-2 px-1">Ano</label>
                <input type="number" value={histYear} onChange={(e) => setHistYear(e.target.value)} min="1994" max="2025" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-white/30 transition-all text-sm" />
              </div>
              <div className="flex items-end">
                <button disabled={histLoading} className="w-full md:w-auto bg-white text-black font-bold h-[46px] px-8 rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {histLoading ? 'Consultando...' : <><Search size={18} /> Pesquisar Índices</>}
                </button>
              </div>
            </form>

            {histData ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500 mb-1">IPCA ({histData.period})</p>
                  <p className="text-2xl font-bold font-montserrat">{histData.ipca}%</p>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500 mb-1">SELIC ({histData.period})</p>
                  <p className="text-2xl font-bold font-montserrat">{histData.selic}%</p>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500 mb-1">CDI ({histData.period})</p>
                  <p className="text-2xl font-bold font-montserrat">{histData.cdi}%</p>
                </div>
              </div>
            ) : !histLoading && (
              <div className="text-center py-10 opacity-30">
                <Calendar size={48} className="mx-auto mb-4" />
                <p>Consulte índices históricos e eles serão salvos no seu perfil.</p>
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Simulator */}
        <section id="simulator" className="mb-20 scroll-mt-28">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Calculator className="text-gray-400" />
              <h2 className="text-2xl font-montserrat font-bold">Simulador de Rentabilidade</h2>
            </div>
            {simulation && (
              <button 
                onClick={handleSaveSimulation}
                className="flex items-center gap-2 text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full border border-white/10 transition-all"
              >
                <Save size={14} /> Salvar Simulação
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
              <div className="glass p-8 rounded-3xl border-l-4 border-l-white">
                <div className="mb-6">
                  <label className="block text-xs uppercase font-bold text-gray-400 mb-3">Taxa Bruta (% a.a.)</label>
                  <div className="relative">
                    <input type="number" step="0.1" value={grossRate} onChange={(e) => setGrossRate(parseFloat(e.target.value) || 0)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-2xl font-black font-montserrat outline-none focus:border-white/30 transition-all pr-12" />
                    <span className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 font-bold">%</span>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-xs uppercase font-bold text-gray-400 mb-3">Período (Meses)</label>
                  <input type="range" min="1" max="60" value={periodMonths} onChange={(e) => setPeriodMonths(parseInt(e.target.value))} className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white mb-2" />
                  <div className="flex justify-between text-[10px] font-bold text-gray-500">
                    <span>1 Mês</span>
                    <span className="text-white bg-white/10 px-2 py-1 rounded">{periodMonths} Meses</span>
                    <span>60 Meses</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase font-bold text-gray-400 mb-3">IPCA Projetado (% a.a.)</label>
                  <input type="number" step="0.01" value={customIPCA} onChange={(e) => setCustomIPCA(parseFloat(e.target.value) || 0)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-white/30 transition-all text-lg font-bold font-montserrat" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="glass p-8 rounded-3xl flex flex-col justify-between">
                <div>
                  <span className="text-xs uppercase font-bold tracking-widest text-gray-500 mb-1 block">Rendimento Líquido</span>
                  <h4 className="text-4xl font-black font-montserrat text-white">{simulation?.netRate.toFixed(2)}% <span className="text-lg font-medium opacity-40">a.a.</span></h4>
                </div>
                <p className="text-xs text-gray-400 mt-8 pt-6 border-t border-white/5">Valor descontando IR de {simulation?.taxRate.toFixed(1)}%.</p>
              </div>

              <div className="bg-white text-black p-8 rounded-3xl flex flex-col justify-between shadow-2xl">
                <div>
                  <span className="text-xs uppercase font-bold tracking-widest opacity-50 mb-1 block">Rendimento Real Líquido</span>
                  <h4 className="text-5xl font-black font-montserrat">{simulation?.realNetRate.toFixed(2)}%</h4>
                </div>
                <p className="text-xs font-medium opacity-70 mt-8 pt-6 border-t border-black/10">Este é o ganho real de poder de compra.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: User Profile / History */}
        {user && (
          <section id="profile" className="mb-20 pt-10 border-t border-white/5 scroll-mt-28">
            <div className="flex items-center gap-3 mb-8">
              <HistoryIcon className="text-gray-400" />
              <h2 className="text-2xl font-montserrat font-bold">Meu Histórico de Atividades</h2>
            </div>
            
            <UserHistory 
              simulations={savedSimulations} 
              searches={savedSearches}
              onDeleteSim={(id) => {
                const updated = savedSimulations.filter(s => s.id !== id);
                setSavedSimulations(updated);
                localStorage.setItem(`ai_sims_${user.id}`, JSON.stringify(updated));
              }}
              onDeleteSearch={(id) => {
                const updated = savedSearches.filter(s => s.id !== id);
                setSavedSearches(updated);
                localStorage.setItem(`ai_searches_${user.id}`, JSON.stringify(updated));
              }}
            />
          </section>
        )}
      </main>

      <footer className="mt-20 border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 opacity-60">
          <Logo className="grayscale" />
          <p className="text-xs text-gray-500">© 2024 Aspirante Investidor. Hub Financeiro Inteligente.</p>
          <div className="flex gap-4">
            <DollarSign size={18} />
            <Bitcoin size={18} />
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;

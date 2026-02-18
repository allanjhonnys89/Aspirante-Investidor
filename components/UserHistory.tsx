
import React from 'react';
import { History, TrendingUp, Calculator, Trash2 } from 'lucide-react';
import { SavedSimulation, SavedSearch } from '../types';

interface Props {
  simulations: SavedSimulation[];
  searches: SavedSearch[];
  onDeleteSim: (id: string) => void;
  onDeleteSearch: (id: string) => void;
}

const UserHistory: React.FC<Props> = ({ simulations, searches, onDeleteSim, onDeleteSearch }) => {
  const hasData = simulations.length > 0 || searches.length > 0;

  if (!hasData) {
    return (
      <div className="glass p-12 rounded-3xl text-center opacity-40">
        <History size={48} className="mx-auto mb-4" />
        <p>Seu histórico de pesquisas e simulações aparecerá aqui.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {simulations.length > 0 && (
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2">
            <Calculator size={14} /> Simulações de Rentabilidade
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {simulations.map((sim) => (
              <div key={sim.id} className="glass p-5 rounded-2xl group">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] text-gray-500">{new Date(sim.timestamp).toLocaleDateString()}</span>
                  <button onClick={() => onDeleteSim(sim.id)} className="text-rose-500/30 hover:text-rose-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-gray-400">Rendimento Real Líquido</p>
                    <p className="text-2xl font-bold font-montserrat text-white">{sim.realNetRate.toFixed(2)}%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-500 uppercase">Taxa Bruta: {sim.grossRate}%</p>
                    <p className="text-[10px] text-gray-500 uppercase">Período: {sim.periodMonths}m</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {searches.length > 0 && (
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2">
            <TrendingUp size={14} /> Pesquisas de Índices
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searches.map((search) => (
              <div key={search.id} className="glass p-5 rounded-2xl group">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] text-gray-500 uppercase font-bold">{search.month}/{search.year}</span>
                  <button onClick={() => onDeleteSearch(search.id)} className="text-rose-500/30 hover:text-rose-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center bg-white/5 p-2 rounded-xl">
                    <p className="text-[9px] text-gray-500">IPCA</p>
                    <p className="text-xs font-bold">{search.data.ipca}%</p>
                  </div>
                  <div className="text-center bg-white/5 p-2 rounded-xl">
                    <p className="text-[9px] text-gray-500">SELIC</p>
                    <p className="text-xs font-bold">{search.data.selic}%</p>
                  </div>
                  <div className="text-center bg-white/5 p-2 rounded-xl">
                    <p className="text-[9px] text-gray-500">CDI</p>
                    <p className="text-xs font-bold">{search.data.cdi}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserHistory;

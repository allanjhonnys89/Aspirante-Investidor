
import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus, ExternalLink } from 'lucide-react';
import { MarketIndicator } from '../types';

interface Props {
  indicator: MarketIndicator;
  loading?: boolean;
}

const IndicatorCard: React.FC<Props> = ({ indicator, loading }) => {
  if (loading) {
    return (
      <div className="glass p-6 rounded-2xl animate-pulse">
        <div className="h-4 w-20 bg-white/10 rounded mb-4"></div>
        <div className="h-8 w-32 bg-white/20 rounded"></div>
      </div>
    );
  }

  const TrendIcon = () => {
    switch (indicator.trend) {
      case 'up': return <ArrowUpRight className="text-emerald-400 w-5 h-5" />;
      case 'down': return <ArrowDownRight className="text-rose-400 w-5 h-5" />;
      default: return <Minus className="text-gray-400 w-5 h-5" />;
    }
  };

  return (
    <div className="glass glass-hover p-6 rounded-2xl flex flex-col justify-between transition-all duration-300 group relative">
      <div className="flex justify-between items-start mb-4">
        <span className="text-xs font-bold uppercase tracking-widest text-gray-400 group-hover:text-white transition-colors">
          {indicator.name}
        </span>
        <TrendIcon />
      </div>
      <div>
        <h3 className="text-3xl font-bold font-montserrat text-white">{indicator.value}</h3>
        <p className="text-[10px] text-gray-500 mt-1 uppercase">Taxa Anualizada</p>
      </div>
      
      {indicator.sources && indicator.sources.length > 0 && (
        <div className="mt-4 pt-4 border-t border-white/5 flex gap-2 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity">
          {indicator.sources.slice(0, 1).map((source, idx) => (
            <a 
              key={idx} 
              href={source.uri} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[9px] text-gray-500 hover:text-white flex items-center gap-1 bg-white/5 px-2 py-1 rounded-full whitespace-nowrap"
            >
              <ExternalLink size={8} /> Fonte: {source.title.substring(0, 15)}...
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default IndicatorCard;

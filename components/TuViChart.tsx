
import React, { memo, useMemo } from 'react';
import { Star, StarType } from '../types';
import { CHI, generateStarsForPalace, calculatePalacePositions } from '../utils/lunar';

interface PalaceProps {
  name: string;
  branch: string;
  gridArea: string;
  isMain?: boolean;
  element: string;
  stars: Star[];
}

const Palace: React.FC<PalaceProps> = memo(({ name, branch, gridArea, isMain, element, stars }) => {
  
  const getStarTypeLabel = (type: StarType) => {
    switch (type) {
      case StarType.MAIN: return "Chính";
      case StarType.GOOD: return "Cát";
      case StarType.BAD: return "Hung";
      default: return "";
    }
  };

  const sortedStars = useMemo(() => {
    return [...stars].sort((a, b) => {
      const priority = { [StarType.MAIN]: 0, [StarType.GOOD]: 1, [StarType.BAD]: 2 };
      return priority[a.type] - priority[b.type];
    });
  }, [stars]);

  const hasMainStar = stars.some(s => s.type === StarType.MAIN);

  return (
    <div 
      className={`palace-card relative p-2 min-h-[140px] flex flex-col justify-between cursor-help group transition-all duration-300 hover:scale-[1.02] hover:z-10 overflow-hidden shadow-sm 
        ${isMain ? 'bg-[#fffde7] border-2 border-[#d32f2f] shadow-[0_0_20px_rgba(211,47,47,0.15)]' : 'bg-white border border-[#d32f2f]/20 hover:border-[#d32f2f]/60'}
        ${!hasMainStar && !isMain ? 'bg-[url("https://www.transparenttextures.com/patterns/diagmonds-light.png")] bg-[length:10px_10px] bg-opacity-50' : ''}
      `}
      style={{ gridArea }}
    >
      {/* Decorative corners for bright theme */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#d32f2f]/30"></div>
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#d32f2f]/30"></div>
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#d32f2f]/30"></div>
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#d32f2f]/30"></div>

      <div className="flex justify-between items-start border-b border-[#d32f2f]/10 pb-1 relative z-10">
        <span className="text-[10px] font-black text-[#d32f2f] opacity-80 tracking-widest uppercase font-traditional bg-[#d32f2f]/5 px-1 rounded">{branch}</span>
        <span className={`text-[12px] font-black font-traditional tracking-wide ${isMain ? 'text-[#d32f2f] drop-shadow-sm scale-110' : 'text-[#2e7d32]'}`}>{name}</span>
      </div>
      
      <div className="flex-grow py-2 flex flex-col gap-1 overflow-hidden relative z-10">
         {!hasMainStar && (
            <div className="flex items-center justify-center my-auto">
                <span className="text-[10px] italic font-bold font-traditional text-[#2e7d32] border border-dashed border-[#2e7d32]/30 px-2 py-0.5 rounded-full bg-[#2e7d32]/5">Vô chính diệu</span>
            </div>
         )}

         {sortedStars.map((star, i) => (
           <div 
             key={i} 
             className={`text-[10px] flex items-center gap-1 font-bold font-traditional transition-all group-hover:translate-x-1 ${
               star.type === StarType.MAIN ? 'text-[#f9a825] uppercase tracking-wide text-[11px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.1)]' : // Gold/Amber for Main Stars, larger
               star.type === StarType.GOOD ? 'text-[#2e7d32]' : // Green for Good Stars
               'text-[#c62828] opacity-90' // Red for Bad Stars
             }`}
           >
             {/* Indicators */}
             {star.type === StarType.MAIN && <span className="text-[#f9a825]">★</span>}
             {star.type === StarType.GOOD && <span className="w-1.5 h-1.5 rounded-full bg-[#2e7d32] shrink-0"></span>}
             {star.type === StarType.BAD && <span className="w-1.5 h-1.5 rounded-full bg-[#c62828] shrink-0"></span>}
             
             <span className={`truncate ${star.type === StarType.MAIN ? 'font-black' : 'font-medium'}`}>{star.name}</span>
             
             {/* DETAILED INFO FOR ALL STARS - Updated Text Color to Green */}
             <span className="text-[8px] font-normal tracking-tighter text-[#1b5e20] ml-auto bg-[#1b5e20]/5 px-1 rounded-sm whitespace-nowrap opacity-80">
               {star.element} • {getStarTypeLabel(star.type)}
             </span>
           </div>
         ))}
      </div>

      <div className="text-[9px] text-[#2e7d32] opacity-70 flex justify-between pt-1 border-t border-[#d32f2f]/10 uppercase font-black italic tracking-tighter relative z-10">
        <span>{element}</span>
      </div>
      
      {/* Texture overlay - lighter for PDF readability */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')] opacity-20 pointer-events-none mix-blend-multiply"></div>
    </div>
  );
});

interface TuViChartProps {
  data: any;
}

const TuViChart: React.FC<TuViChartProps> = ({ data }) => {
  const branchGridMap: Record<string, string> = {
    'Tý': '4 / 3', 'Sửu': '4 / 2', 'Dần': '4 / 1', 'Mão': '3 / 1',
    'Thìn': '2 / 1', 'Tỵ': '1 / 1', 'Ngọ': '1 / 2', 'Mùi': '1 / 3',
    'Thân': '1 / 4', 'Dậu': '2 / 4', 'Tuất': '3 / 4', 'Hợi': '4 / 4',
  };

  const branchElements: Record<string, string> = {
    'Tý': 'THỦY', 'Sửu': 'THỔ', 'Dần': 'MỘC', 'Mão': 'MỘC',
    'Thìn': 'THỔ', 'Tỵ': 'HỎA', 'Ngọ': 'HỎA', 'Mùi': 'THỔ',
    'Thân': 'KIM', 'Dậu': 'KIM', 'Tuất': 'THỔ', 'Hợi': 'THỦY',
  };

  const dynamicPalaces = calculatePalacePositions(data.lunar.month, data.hour);

  return (
    <div className="max-w-4xl mx-auto p-4 bg-[#fffde7] shadow-[0_10px_40px_rgba(0,0,0,0.1)] border-[6px] border-[#d32f2f] relative overflow-hidden transition-all duration-1000 rounded-sm">
      {/* Chart Background Texture */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper.png')] opacity-100 pointer-events-none"></div>

      <div className="grid grid-cols-4 grid-rows-4 gap-1 relative z-10">
        
        {/* Center Heart - Brightened */}
        <div className="col-start-2 col-end-4 row-start-2 row-end-4 flex flex-col items-center justify-center p-4 border-2 border-[#d32f2f]/20 relative group overflow-hidden bg-white/80 shadow-inner">
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
             <img src="https://www.svgrepo.com/show/305373/bagua.svg" className="w-[120%] h-[120%] animate-spin-slow text-[#d32f2f]" alt="bagua" />
          </div>
          
          <div className="z-10 text-center space-y-3">
            <h2 className="text-4xl md:text-5xl font-calligraphy font-black text-[#d32f2f] drop-shadow-sm tracking-tight">{data.name || 'Vô Danh'}</h2>
            <div className="text-[10px] space-y-2 font-bold leading-relaxed tracking-wider font-traditional text-[#2e7d32]">
              <div className="flex flex-col gap-1 items-center">
                 <span className="text-[#f9a825] uppercase tracking-[0.2em] text-xs mb-1 border-b border-[#f9a825]/30 pb-1 font-black">{data.lunar.canChiYear}</span>
                 <p className="font-bold">{data.gender === 'Nam' ? 'Nam Mạng' : 'Nữ Mạng'} • {data.element}</p>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] mt-2 text-left bg-[#d32f2f]/5 p-2 rounded text-[#2e7d32]">
                <p>Dương: {data.day}/{data.month}/{data.year}</p>
                <p>Âm: {data.lunar.day}/{data.lunar.month}</p>
                <p>Giờ: {data.hour}:{data.minute}</p>
                <p>Mệnh Cục: {data.element.split(' ')[0]}</p>
              </div>
            </div>
          </div>
        </div>

        {CHI.map((branch) => {
          const palaceName = dynamicPalaces[branch];
          return (
            <Palace 
              key={branch}
              name={palaceName}
              branch={branch}
              gridArea={branchGridMap[branch]}
              isMain={palaceName === 'Mệnh'}
              element={branchElements[branch]}
              stars={generateStarsForPalace(branch, data.hour, palaceName)}
            />
          );
        })}
      </div>
      
      <div className="mt-6 flex justify-center gap-6 text-[9px] font-black uppercase tracking-widest font-traditional border-t border-[#d32f2f]/10 pt-4 text-[#2e7d32] opacity-90">
        <div className="flex items-center gap-2"><span className="text-[#f9a825]">★</span> Chính Tinh</div>
        <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#2e7d32]"></span> Cát Tinh</div>
        <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#c62828]"></span> Hung Tinh</div>
      </div>
    </div>
  );
};

export default memo(TuViChart);

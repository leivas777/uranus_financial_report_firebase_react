import { ResponsivePie } from "@nivo/pie";
import { useMemo } from "react"

const ResponsivePieChart = ({ data }) => {

  const chartColors = useMemo(() => {
    if(data && data.length >0 && data[0].color){
      return{datum: 'data.color'}
    }
    return {scheme: 'nivo'}
  }, [data])

  return <div style={{height:'300px', width: '100%'}}>
    <ResponsivePie
    data = { data }
    margin={{ top: 40, right: 80, bottom: 80, left: 80 }}
    innerRadius={0}
    padAngle={0.6}
    cornerRadius={2}
    activeOuterRadiusOffset={8}
    colors={chartColors}
    borderWidth={1}
    enableArcLinkLabels={false}
    arcLinkLabelsSkipAngle={10}
    arcLinkLabelsTextColor="#282b33"
    arcLinkLabelsThickness={2}
    arcLinkLabelsColor={{ from: 'color '}}
    arcLabelsSkipAngle={10}
    arcLabelsTextColor={{ from: 'color', modifiers: [['darker', 2]] }}

    arcLabelsComponent={({ datum, arc }) => {

          if (!arc || !arc.centroid || datum.value === 0) {
            return null; // Não renderiza o label se o arco ou o centroide não existem, ou se o valor é zero.
          }

          const [centerX, centerY] = arc.centroid; // Agora, esta linha só será executada se 'arc' e 'arc.centroid' existirem.

          // 2. Formatação do valor
          const formattedValue = datum.value.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });

          // 3. Renderização do texto SVG
          return (
            <text
              x={centerX}
              y={centerY}
              textAnchor="middle"
              dominantBaseline="middle"
              style={{
                fill: '#fff', // Cor do texto (branco para contraste)
                fontSize: '14px',
                fontWeight: 'bold',
                pointerEvents: 'none', // Impede que o texto bloqueie eventos de mouse
              }}
            >
              {formattedValue}
            </text>
          );
        }}
    legends={[
        {
            anchor: 'right',
            direction: 'column',
            translateY: 56,
            itemWidth: 100,
            itemHeight: 18,
            symbolShape: 'circle'
            
        }
    ]}
    isInteractive={true}
    enableArcLabels={true}
    tooltip={({ datum }) => (
        <div style={{
            padding: '12px',
            background: '#333',
            color: '#fff',
            fontSize: '14px',
            borderRadius: '4px',
        }}>
            <strong>{datum.id}</strong>: {datum.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </div>
    )}
    />
  </div>;
};

export default ResponsivePieChart;

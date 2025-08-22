import { ResponsiveLine } from "@nivo/line"

const ResponsiveLineChart = ({ data, chartTitle, xAxisLegend, yAxisLegend }) => {
    return <div style={{height:'200px', width: '100%'}}>
        <h6 style={{textAlign: 'center'}}>{ chartTitle }</h6>
        <ResponsiveLine
            data={data}
            margin={{ top: 5, right: 110, bottom: 70, left: 80}}
            
            yScale={{type: 'linear', min: 'auto', max: 'auto', stacked: false, reverse: false}}
            axisBottom={{
                legend: xAxisLegend, 
                legendOffset: 36,
                tickSize:5,
                tickRotation: 0,
            }}
            axisLeft={{
                legend: yAxisLegend,
                legendOffset: -70,
                tickSize: 5,
                tickPadding: 5, 
                tickRotation: 0,
                format: value => value.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits:0})
            }}
            pointSize={10}
            pointColor={{ theme: 'background'}}
            pointBorderWidth={2}
            pointBorderColor={{ from: 'seriesColor'}}
            pointLabelYOffset={-12}
            enableTouchCrosshair={true}
            useMesh={true}
            tooltip={({point})=>{
                const formattedValue = point.data.y.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits:2});

                return (
                    <div style={{
                        background: 'white',
                         padding:'9px 20px',
                         border: '1px solid #ccc',
                         borderRadius: '4px',
                         color: '#333',
                         fontSize: '10px',                         
                         borderColor: point.seriesColor,
                         
                        }}>
                            <strong style={{color: point.seriesColor}}>{point.seriesId}:</strong>{formattedValue}
                            <br/>
                            <span>Mês: { point.data.xFormatted}</span>
                            </div>
                )
            }}
            legends={[
                {
                    anchor: 'bottom-right',
                    direction: 'column',
                    justify: false,
                    translateX: 100,
                    translateY: 0,
                    itemsSpacing:4,
                    itemWidth: 80,
                    itemHeight: 20,
                    symbolSize: 8,
                    symbolShape:'circle',
                    symbolBorderColor: 'rgba(0,0,0,.5)',
                    effects: [
                        {
                            on: 'hover',
                            style: {
                                itemBackground: 'rgba(0, 0, 0, .03)',
                                itemOpacity: 1
                            }
                        }
                    ]
                }
            ]}
            colors={{datum: 'color'}}
            lineWidth={3}
            curve="monotoneX"
            theme={{
                axis: {
                    ticks:{
                        text:{
                            fontSize: 8
                        }
                    },
                    legend:{
                    text:{
                        fontSize:10
                    }
                }
                },
                legends:{
                    text:{
                        fontSize:10
                    }
                },             
            }}

            
        />
    </div>
}

export default ResponsiveLineChart
import { ResponsiveBar } from "@nivo/bar"

const ResponsiveBarChart = ({ data }) => {
  return (
    <div style={{height:'300px', width: '100%'}}>
        <ResponsiveBar
        data = { data }
        keys = {['value']}
        indexBy="id"
        margin={{top: 20, right:30, bottom: 60, left: 60 }}
        padding={0.3}
        valueScale={{type:'linear'}}
        indexScale={{ type:'band', round: true}}
        color={{scheme:'category10'}}
        axisBottom={{
            tickSize:5,
            ticPadding:5,
            tickRotation:0,
            legend: 'Categoria',
            legendPosition: 'middle',
            legendOffset: 40
        }}
        axisLeft={{
            tickSize:5,
            tickPadding:5,
            tickRotation:0,
            legend:'Valor(BRL)',
            legendPosition:'middle',
            legendOffset:-40
        }}
        labelSkipWidth={12}
        labelSkipHeight={12}
        labelTextColor={{
            from: 'color',
            modifiers:[
                ['darker', 1.6]
            ]
        }}
        animate={true}
        motionConfig='gentle'
        legends={[
            {
                dataFrom: 'keys',
                anchor: 'bototm-right',
                direction: 'column',
                justify: false,
                translateX:120,
                translateY:0,
                itemsSpacing: 2,
                itemWidth: 100,
                itemHeight: 20,
                itemDirection: 'left-to-right',
                itemOpacity: 0.85,
                symbolSize: 20,
                effects:[
                    {
                        on:'hover',
                        style:{
                            itemOpacity:1
                        }
                    }
                ]
            }
        ]}
        role='application'
        atiaLabel="Nivo bar chart demo"
        barAriaLabel={e=>e.id+':'+e.formattedValue+'in category:'+e.indexBy}
        />
        

    </div>
  )
}

export default ResponsiveBarChart
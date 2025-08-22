import styles from "./Home.module.css";

const Home = () => {
  const rightBannerImgUrl =
    "https://plus.unsplash.com/premium_photo-1661443822504-0e382dbc1e48?q=80&w=1611&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D";
  return (
    <div className={styles.home}>
      <div className={styles.top_banner}>
        <div className={styles.left}>
          <h3>Precisa de ajuda para controlar suas finanças?</h3>
          <span>O Uranus pode te ajudar!</span>
          <h4> É fácil e automático!</h4>
          <h5>
            Você cansou de não saber o quanto você ganha está sendo utilizado e
            onde você está gastando mais?
          </h5>
          <h5>
            Está na hora de começar a se organizar e fazer o dinheiro trabalhar
            por você!
          </h5>
          <button className="btn">Quero me organizar financeiramente!</button>
        </div>
        <div className={styles.right}>
          <img src={rightBannerImgUrl} alt="" />
        </div>
      </div>
      <div className={styles.mid_banner}>
        <div className={styles.top}>
          <h4>
            Quais são as <span>vantagens</span>?
          </h4>
        </div>
        <div className={styles.elements_container}>
          <div className={styles.elements}>
            <div className={styles.element}>
              <div className={styles.element_image}>
                <img
                  src="data:image/png;base64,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"
                  alt="external-bank-statement-finance-smashingstocks-outline-color-smashing-stocks-2"
                ></img>
              </div>
              <div className={styles.element_text}>
                Unificamos seu extrato em um app só
              </div>
            </div>
            <div className={styles.element}>
              <div className={styles.element_image}>
                <img
                  src="data:image/png;base64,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"
                  alt="external-payments-automotive-dealership-flaticons-lineal-color-flat-icons-5"
                ></img>
              </div>
              <div className={styles.element_text}>
                Um assistente de contas a pagar na palma da mão
              </div>
            </div>
            <div className={styles.element}>
              <div className={styles.element_image}>
                <img
                  src="data:image/png;base64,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"
                  alt="money-box"
                ></img>
              </div>
              <div className={styles.element_text}>
                Um auxiliar de planejamento financeiro
              </div>
            </div>
            <div className={styles.element}>
              <div className={styles.element_image}>
                <img
                  src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA8CAYAAAA6/NlyAAAACXBIWXMAAAsTAAALEwEAmpwYAAAHF0lEQVR4nO1ba2xURRQeo5D4x2hUNECiYtmZndntdme2WwppK9KiLdS+aSmlQLFQHoXSFsuzUkoLQlESCZVHy1PkJYoREH5pNBr/aIL4w8SS4JOgUYhGDELHnOmdstC724d3d28NX3KS7b1zz5zvnjNnzhwuCEUAMUw8jRmvxZSfxZR/Rxi/BgK/MRVnMBU1jlj/U2iwY7TbN4owcYBQfoMwIUMJpvwfTPk+jD1PosEIwnxFhPGrQIbG+mV2UamsbWiSm3a2yzcOH1UCv+FadmGpGqPIU37V4eRT0GACZnyx9twLU0rk5vY9su2dEyGlpW2PzCwoueV1KhaiwQBM+TTCRCd1+WRFzTJTchPSs2RqRo7pvYqaOul0+YB0J0QJsjMw9g7HVFwBD5mRBS/mlczq9mLutFmm3p9bXae9fCXG7R+J7ArM+EEdxmZkRUJKj2QF18xITy6YpknvRzb27nVIPkDuTgJ5xV2ezcgpklv27pdb9h6QGTmF6lrO1Bk9xr/avlclMtA52uMZgewGQkUdGA/Z2Gxt8oRkRQ6I6mtb9uzv8rI/2fSZrMLpxpYlapDdQBg/AcYtXdtsarzXn9SDMAgkr9RJ5gmsZs06Tfg4shuwqqCEbNm529T4nOIZRkgX9iAdTGCfVoSZuIjsBmIUGVBQmBn/2u693V7WYQwFB6zVYIRBl+Hh35DdQJj4G4xrPWROWCciWON6PYPAS4CXYTYedBmE/0R2A6H8AhgHYdiXcA3M0rnFM03HbNzZZoQ0/wbZDYTxU2AcJJq+Vlc6S/P45JBJi1DxHrIbCONVYBxsJabbUnyIbSkhJci2ZNTWlC9AdsNoj2cEYeImdcfLzbt6ZmpYu4FZGsimZ3eFdF5JWY/xoAN0wbHR5Up4DNkRhIl2IABlYQ8C7ealpS/xGdNMnZlfrMdsR3YFxt7henuau+Ql0ywNBwZNNn/6bFOygYcHSuMfR3aGwymyILThiGdGurfqCsgax8ObhPHJaDAAU1HZZbBQodmyq/etCtZsdxhTfsPBxDw0mOB0imwISdXiccerjFu9plFu3NHW3eKBfRa2HrgHY4wi43fMvJlRNp4nEcY/x4z/jJn4wzDsOqHiMmb8PGHiNKb8FSfzFhIS/7B+DrIrobxNje21iSeuYyZ2jIqNHaafdzjEI9D1AN1qDia+Jkz8oqMHKjBM+SWwDWy0jDChvKM3g2/1olSH8mMn800XQgyB52Pi4h41wlyNcXkSlAT2r4AcjKWUDiVMlBLKP+lLtzNg3g4LCQsVmrrjCGtu21uHVYZdv22HXN68SZZX1ao91uXxBxrxPaFiqqHmHn393MUOJcbfnbf1w6j4IfDFZOQWyvKqpXLFhk1yfet2VXdvO3Sk+3ChT1SwO1hGGDP+JSht2traa/LZfuSYrK5fK5MnTArwAD/qdrsfCkZY3aP8mL6fnJohq+sbla7e5lu3tVXX219YRpgwfhSU1q5p6tPBQEvV6gbp4WN12J4LRhgz/hX8hrFLVjf0aw5IhIb+w5a3b6aWVfTLGBAIwXEpz9223u4grATGBDsmhpKisgrt4aWWEcbMN1YZNf75fhsE8vqbB2Vi8sSghBNT0tSYgegGm5QelzfRMsJUZU5+FSqgUB2KUKLPtmaE4d5AdIItqipTJSgdiqwEpnwfGPfiopoBGQcSjPBA9c2urNY6diOr4XSKDBV+Saly1/F3o04YbABb4HmH05duOWFUUHAvoeLbUK3YSBIGG4y9/gLYFs5DgYREMRAvW0UY5k56Nj283RAhxBDMxNY+l3oRErBJl7CWgjDREm1yQYWKjZYTxoz/CsqPfnC6OySjLUdOndSEL1tOmNyx/uwi2q67hP8ryF0Pd/zvQ/pHUAyJwjZJ6+T7XVsT5ZcsJ4wZ3xD17SfoXsw3WE6YUjrUIK08bQeBJh6hoiklJeU+FE5U1jcvr3y5WUZL0jILdJXVjCKB+Ssbn6isb+qMBtmF9U0y1mgbYbdwR4Sww+UtccWNuV5aWRtxwlPnLtbr9jyKFAgVy2DS8Rk5ESc8Pj1Hh/PKSH8W3Mk8CXLBqsaIkV2wap10xakGfmfEv6/GTHwGb7qgbH7ECE+ZPU9n508jShaAXWIRTJ40MTNihJPTMjXhShRpjIqNHQafIzjd8bJieUPYyc5b0SCp26/+7Spqn0Bgys/CG8+bMSfshHNLy7V3z0SFLABT7ywwYuz49LAThjmMunkmihZiYvwPEMr/gmZ4ed3qsJGdU1cvnaqc5Nc8Hs+DKJrAVLwNbz6reFbYCGcVlxmtHH4sqmQBmIp8MMY/LjVshEG3sX7zUbQxcsyY+zETP4FBk6dMl/NXrbWMKOiaZPxPF5gD5kJ2AKaioF+fJ/S7Dctv2MK7KADEJdIwEx+pM6qF511M+YdOpy/VKkP/BZLmp7MZt4AgAAAAAElFTkSuQmCC"
                  alt="external-financial-marketing-soft-fill-soft-fill-juicy-fish"
                ></img>
              </div>
              <div className={styles.element_text}>
                Tenha noção atualizada da sua saúde financeira
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;

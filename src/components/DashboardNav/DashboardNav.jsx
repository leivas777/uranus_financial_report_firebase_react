//CSS
import styles from "./DashboardNav.module.css";
//Boostrap
import Dropdown from "react-bootstrap/dropdown";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import NavDropdown from "react-bootstrap/NavDropdown";

const DashboardNav = () => {
  return (
    <Navbar expand="lg" className={styles.nav}>
      <Navbar.Toggle aria-controls="navbar-dark-example" />
      <Navbar.Collapse id="navbar-dark-example">
        <Nav>
          <NavDropdown
            id="nav-dropdown-dark-example"
            title="Uploads"
            className={styles.nav_title}
          >
            <NavDropdown.Item className={styles.nav_item} href="/uploads/bankslips">
              Extrato
            </NavDropdown.Item>
            <NavDropdown.Item className={styles.nav_item} href="/uploads/creditcard">
              Fatura Cartão
            </NavDropdown.Item>
            <NavDropdown.Item className={styles.nav_item} href="/uploads/manualentry">
              Gasto Manual
            </NavDropdown.Item>
            <Dropdown.Divider />
            <NavDropdown
              className={styles.nav_dropdown}
              title="Investimentos"
              drop="end"
            >
              <NavDropdown.Item className={styles.nav_item} href="#action/3.2">
                Previdência Privada
              </NavDropdown.Item>
              <NavDropdown.Item className={styles.nav_item} href="#action/3.2">
                Ações
              </NavDropdown.Item>
              <NavDropdown.Item className={styles.nav_item} href="#action/3.2">
                Renda Fixa
              </NavDropdown.Item>
            </NavDropdown>
          </NavDropdown>
        </Nav>
        <Nav>
          <NavDropdown
            id="nav-dropdown-dark-example"
            title="Faturas"
            className={styles.nav_title}
          >
            <NavDropdown.Item className={styles.nav_item} href="#action">
              Cupom Fiscal
            </NavDropdown.Item>
            <NavDropdown.Item className={styles.nav_item} href="#action">
              Nota Fiscal
            </NavDropdown.Item>
          </NavDropdown>
        </Nav>
      </Navbar.Collapse>
    </Navbar>
  );
};

export default DashboardNav;

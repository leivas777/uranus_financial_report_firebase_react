import { useEffect, useRef, useState } from "react";
import { db } from "../../firebase/config";
import {
  collection,
  query,
  onSnapshot,
  orderBy,
  QuerySnapshot,
} from "firebase/firestore";
import { useAuthValue } from "../../context/AuthContext";

export const useCategories = () => {
  const { user } = useAuthValue();
  const userId = user.uid;

  const [categories, setCategories] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const globalCatsRef = useRef([]);
  const userCatsRef = useRef([]);

  const initialGlobalLoaded = useRef(false);
  const initialUserLoaded = useRef(false);

  useEffect(() => {
    setLoading(true);
    setError(null);

    initialGlobalLoaded.current = false;
    initialUserLoaded.current = false;
    globalCatsRef.current = [];
    userCatsRef.current = [];

    const unsubscribes = [];

    const combineAndSet = () => {
      let combined = [...globalCatsRef.current];
      const globalNames = new Set(
        globalCatsRef.current.map((cat) => cat.name.toLowerCase())
      );

      userCatsRef.current.forEach((userCat) => {
        const userCatNameLower = userCat.name.toLowerCase();

        const existingGlobalIndex = combined.findIndex(
          (g) => g.name.toLowerCase() === userCatNameLower
        );

        if (existingGlobalIndex > -1) {
          combined[existingGlobalIndex] = { ...userCat, isUserSpecific: true };
        } else {
          combined.push({ ...userCat, isUserSpecific: true });
        }
      });
      combined.sort((a, b) => a.name.localeCompare(b.name));

      setCategories(combined);

      if (
        initialGlobalLoaded.current &&
        (userId ? initialUserLoaded.current : true)
      ) {
        setLoading(false);
      }
    };
    const globalCollectionRef = collection(db, "globalCategories");
    const qGlobalCategories = query(
      globalCollectionRef,
      orderBy("name", "asc")
    );
    const unsubscribeGlobal = onSnapshot(
      qGlobalCategories,
      (querySnapshot) => {
        globalCatsRef.current = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          isGlobal: true,
        }));
        initialGlobalLoaded.current = true;
        combineAndSet();
      },
      (err) => {
        console.error("Erro ao buscar categorias globais:", err);
        setError((prev) =>
          prev
            ? `${prev}; Erro ao carregar categorias globais: ${err.message}`
            : `Erro ao carregar categorias globais: ${err.message}`
        );
        initialGlobalLoaded.current = true; // Marca como carregado mesmo em erro para não travar o loading
        combineAndSet(); // Tenta combinar mesmo se houver erro em um dos lados
      }
    );
    unsubscribes.push(unsubscribeGlobal);

    if (userId) {
      const userCollectionRef = collection(db, `users/${userId}/categories`);
      const qUserCategories = query(userCollectionRef, orderBy("name", "asc"));
      const unsubscribeUser = onSnapshot(
        qUserCategories,
        (querySnapshot) => {
          userCatsRef.current = querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            isUserSpecific: true,
          }));
          initialUserLoaded.current = true;
          combineAndSet();
        },
        (err) => {
          console.error("Erro ao buscar categorias do usuário:", err);
          setError((prev) =>
            prev
              ? `${prev}; Erro ao carregar categorias do usuário: ${err.message}`
              : `Erro ao carregar categorias do usuário: ${err.message}`
          );
          initialUserLoaded.current = true; // Marca como carregado mesmo em erro
          combineAndSet(); // Tenta combinar
        }
      );
      unsubscribes.push(unsubscribeUser);
    } else {
      initialUserLoaded.current = true;
      userCatsRef.current = [];
      combineAndSet();
    }

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [userId]);
  return { categories, error, loading };
};

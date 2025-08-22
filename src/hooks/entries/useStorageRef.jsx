import { ref} from "firebase/storage"
import { storage } from "../../firebase/config"

const uploadTemporaryFile = async (file, userId) => {
    if(!userId){
        console.error("Usuário não autenticado. Não é possível fazer upload temporário!")
        return;
    }

    const storageRef = ref(storage, `temp_uploads/${userId}/${file.name}`);

    return storageRef
}
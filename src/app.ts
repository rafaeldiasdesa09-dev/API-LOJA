// app.ts — seu primeiro servidor Express!
import express, { Request, Response, NextFunction } from "express";

// 1. Criar a aplicação Express
const app = express();

// 2. Definir a porta onde o servidor vai escutar
const PORT = 3000;

app.use(express.static("public"));

// Middleware de Logger — registra cada requisição no console
app.use((req: Request, res: Response, next: NextFunction) => {
  const agora = new Date().toLocaleTimeString();
  console.log(`[${agora}] ${req.method} ${req.url}`);

  // OBRIGATÓRIO: chamar next() para passar para o próximo middleware/rota
  next();
});

// Função que RETORNA um middleware de validação
function validarCampos(camposObrigatorios: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const erros: string[] = [];

    for (const campo of camposObrigatorios) {
      if (!req.body[campo] && req.body[campo] !== 0) {
        erros.push(`Campo '${campo}' é obrigatório`);
      }
    }

    if (erros.length > 0) {
      res.status(400).json({ sucesso: false, erros });
      return;  // PARA aqui, não chama next()
    }
    next();  // Tudo OK, segue para a rota!
  };
}

app.use(express.urlencoded({ extended: true }));

app.use(express.json());

app.set("view engine", "ejs");      // Diz ao Express: use EJS
app.set("views", "./src/views");    // Pasta onde estão as views


interface Produto {
  id: number;
  nome: string;
  preco: number;
  categoria: string;
  marca: string;
}

interface CriarProdutoBody {
    nome: string;
    preco: number;
    categoria: string;
    marca: string;
}

interface AtualizarProdutoBody {
  nome?: string;   // opcional — só atualiza o que for enviado
  preco?: number;
  categoria?: string;
  marca?: string;
}

interface ProdutosParams {
  id: string;  // params SEMPRE é string!
}

interface FiltroQuery {
  turma?: string;
  aprovados?: string;  // query SEMPRE é string!
}

interface ApiResponse<T> {
  sucesso: boolean;
  dados?: T;
  erro?: string;
  erros?: string[];
}



let produtos: Produto[] = [];
let proximoId = 1;


app.get("/", (req: Request, res: Response) => {
  res.send("servidor da loja :)");
});

app.get("/pagina/produtos", (req: Request, res: Response) => {
  res.render("produtos", { produtos });
});

app.get("/cadastro", (req: Request, res:Response)=>{
  res.render("cadastrar")
})


// POST — cadastrar novo protduto
app.post("/produtos", validarCampos(["nome", "preco", "categoria", "marca"]), (req: Request<{}, {}, CriarProdutoBody>, res: Response) => {
  const { nome, preco, categoria, marca } = req.body;  // TS sabe os tipos!

  const erros: string[] = [];

  if (!nome || typeof nome !== "string")
    erros.push("nome é obrigatório e deve ser texto");

  if (preco === undefined || typeof preco !== "number")
    erros.push("nota é obrigatória e deve ser número entre 0 e 10");

  if (erros.length > 0) {
    res.status(400).json({ sucesso: false, erros });
    return;
  }

  const novoProduto: Produto = { id: proximoId++, nome, preco, categoria, marca };
  produtos.push(novoProduto);
  res.status(201).json({ sucesso: true, dados: novoProduto });;  // 201 = Created!
});

app.post("/produto/cadastrar",
  (req: Request<{}, {}, CriarProdutoBody>, res: Response) => {

  const { nome } = req.body;
  const preco = Number(req.body.preco);  // Form envia como STRING!
  // Validação
  const { categoria } = req.body;
  const { marca } = req.body;

  if (!nome || isNaN(preco)) {
    res.redirect("/pagina/cadastrar?erro=dados-invalidos");
    return;
  }

  // Adicionar ao array
  const novoProduto : Produto = { id: proximoId++, nome, preco, categoria, marca };
  produtos.push(novoProduto);

  // Redirecionar para a página de lista (padrão PRG)
  res.redirect("/pagina/produtos?sucesso=true");
});


// PUT /produtos/:id — Atualizar produtos existente no array
app.put(
  "/produtos/:id",
  (req: Request<{ id: string }, {}, AtualizarProdutoBody>, res: Response) => {
    const id = Number(req.params.id);

    const index = produtos.findIndex((a) => a.id === id);

    if (index === -1) {
      return res.status(404).json({ erro: "produto não encontrado" });
    }

    const produto = produtos[index];

    if (!produto) {
      return res.status(404).json({ erro: "produto não encontrado" });
    }

    const { nome, preco, categoria, marca } = req.body;

    // Atualiza apenas o que vier
    produtos[index] = {
      ...produto,
      nome: nome ?? produto.nome,
      preco: preco ?? produto.preco,
      categoria: categoria ?? produto.categoria,
      marca: marca ?? produto.marca,
    };

    res.json(produtos[index]);
  }
);



//DELETE

// DELETE /produtos/:id — Remove um produto do array
app.delete("/produtos/:id", (req: Request, res: Response) => {
  // 1. Converter o ID dos parâmetros para número
  const id = Number(req.params.id);

  // 2. Encontrar o índice do produto
  const index = produtos.findIndex(p => p.id === id);

  // 3. Validar se o produto existe
  if (index === -1) {
    res.status(404).json({ 
      sucesso: false, 
      erro: "Produto não encontrado" 
    });
    return; // Encerra a execução para não tentar remover
  }

  // 4. Remover o produto (splice retorna um array com os itens removidos)
  const [produtoRemovido] = produtos.splice(index, 1);

  // 5. Retornar confirmação
  res.json({ 
    sucesso: true,
    mensagem: "Produto removido com sucesso", 
    produto: produtoRemovido 
  });
});

// 3. Iniciar o servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});
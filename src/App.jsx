
import './App.css'
import { useState } from 'react';

function App() {


  const [input, setInput] = useState("");



  const [messages, setMessages] = useState([]);

  const [loading,setLoading]=useState(false);

  const [error,seterror]=useState("");

  const [conversationId, setConversationId] =
    useState(() => crypto.randomUUID());

  const [selectedFile, setSelectedFile] = useState(null);

  const [uploading, setUploading] = useState(false);

  const [uploadError, setUploadError] = useState("");

  const [documents, setDocuments] = useState([]);

  const [ragMode, setRagMode] = useState(false);

  const [selectedDocumentId, setSelectedDocumentId] = useState("");


  async function sendMessage() {
    try {
      if (!input.trim()) {
          return;
      }

      seterror("");
      setLoading(true);

      const newMessage = {
          id: crypto.randomUUID(),
          role: "user",
          content: input
      };

      const assistantId = crypto.randomUUID();

      const assistantMessage = {
          id: assistantId,
          role: "assistant",
          content: ""
      };        

      

      setMessages(prev => [
          ...prev,
          newMessage,
          assistantMessage
      ]);               


      setInput("");

      const url = ragMode
        ? "http://localhost:8080/api/chat/rag/stream"
        : "http://localhost:8080/api/chat/stream";

      const requestBody = ragMode
        ? JSON.stringify({
                  documentId: selectedDocumentId || null,
                  question: newMessage.content,
                  conversationId: conversationId,
                  topK: 3
              })
        : JSON.stringify({
                  message: newMessage.content,
                  conversationId: conversationId
              });

            const response = await fetch(url,
          {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
                },
              body: requestBody
          }
      );
      if (!response.ok) {
      throw new Error("HTTP错误：" + response.status);
  }
      // TODO 1：获取 response.body 的读取器
      const reader = response.body.getReader();
      

      // TODO 2：创建 UTF-8 TextDecoder
      const decoder = new TextDecoder("utf-8");

      
      let buffe="";
      while (true) {

          // TODO 3：读取数据，获取 done 和 value
          const {done,value}=await reader.read();

          // TODO 4：如果 done 为 true，结束循环
          if(done)
            break;

          // TODO 5：将 value 解码为字符串

          buffe+= decoder.decode(value,{
            stream:true
          })

          const events = buffe.split(/\r?\n\r?\n/)
          buffe = events.pop() ?? "";
          for (const event of events) {
            const lines = event.split(/\r?\n/);

          const text = lines
              .filter(line => line.startsWith("data:"))
              .map(line => line.slice(5).replace(/^ /, ""))
              .join("\n");  

          console.log(text);

          // TODO：更新指定的 AI 消息
          setMessages(prev =>
              prev.map(msg => {

                  if (msg.id === assistantId) {

                      return {
                          ...msg,
                          content: msg.content + text
                      };
                  }

                  return msg;
              })
          );

          }

  }

      } catch (e) {
        console.log(e);
        seterror("请求出错，请检查网络");
      }finally{
        setLoading(false);
      }
  }

  function selectDocument(documentId) {

    // TODO 1：如果模型正在回答，禁止切换
    if(loading==ture){
        return;
    }
        

    // TODO 2：判断是选择文档还是取消选择
    if(documentId==null){
        createMessage();
        return;
    }

    // TODO 3：更新 selectedDocumentId
    selectedDocumentId(documentId)


    // TODO 4：调用 createMessage() 创建新会话

}

  function createMessage(){
      if (loading) {
          return;
      }

      setConversationId(crypto.randomUUID());
      setMessages([]);
      setInput("");
      seterror("");
  }

  async function uploadFile() {

      // TODO 1：检查是否选择文件
  if (!selectedFile || uploading) {
      return;
  }

  setUploading(true);
  setUploadError("");

      // TODO 2：设置 uploading 为 true

      // TODO 3：清空之前的上传错误

      try {

          // TODO 4：创建 FormData
      

          // TODO 5：将选中的文件添加到 FormData

          const formData = new FormData();
          formData.append("file", selectedFile);

          // TODO 6：使用 fetch 请求上传接口
          const response = await fetch(
            "http://localhost:8080/api/knowledge/upload",
            {
                method: "POST",
                body: formData
            }
          );

          // TODO 7：判断 response.ok
           if (!response.ok) {
            throw new Error("HTTP错误：" + response.status);
           }

          // TODO 8：解析返回的 JSON
          const data = await response.json();

          // TODO 9：将文档添加到 documents
          const newDocument = {
              documentId: data.documentId,
              filename: selectedFile.name,
              chunkCount: data.TextChunkSize
          };
          setDocuments(prev => [...prev, newDocument]);

      } catch (e) {

          // TODO 10：记录错误信息
           console.log(e);
            setUploadError(e.message || "文件上传失败");
      } finally {

          // TODO 11：恢复 uploading 状态
          setUploading(false);
      }
  }

  return (
      <section >  
        <div>
          <button onClick={createMessage}disabled={loading}>{loading? "请求中":"新建对话"}</button>
          <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          />
        <button
            disabled={loading}
            onClick={() => selectDocument(doc.documentId)}
        >
            {selectedDocumentId === doc.documentId
                ? "取消选择"
                : "选择"}
        </button>          {messages.map((message) => (
            <p key={message.id}>{message.role}：{message.content}</p>
            ))}
            {error}
        </div>


        <div>
          <h2>知识库管理</h2>
          <label>
          <input
              type="checkbox"
              checked={ragMode}
              onChange={e => setRagMode(e.target.checked)}
              disabled={loading}
          />
          知识库问答模式
      </label>

          <input
              type="file"
              accept=".txt,.md,.pdf"
              disabled={uploading}
              onChange={(e) => {
                  setSelectedFile(e.target.files[0] ?? null);
              }}
          />

          <button
              onClick={uploadFile}
              disabled={uploading || !selectedFile}
          >
              {uploading ? "上传中" : "上传文件"}
          </button>
          
            <p>
                当前检索范围：
                {ragMode
                    ? (currentDocument?.filename || "全部文档")
                    : "普通聊天"}
            </p>          

            <p>{uploadError}</p>

            {documents.map(doc => (
                <div key={doc.documentId}>

                    <p>
                        文件名：{doc.filename}
                        切片数：{doc.chunkCount}
                    </p>

                    <button
                        onClick={() => setSelectedDocumentId(
                            selectedDocumentId === doc.documentId
                                ? ""
                                : doc.documentId
                        )}
                    >
                        {selectedDocumentId === doc.documentId
                            ? "取消选择"
                            : "选择"}
                    </button>

                </div>
            ))}

        </div>
        
      </section>

  )
}
export default App
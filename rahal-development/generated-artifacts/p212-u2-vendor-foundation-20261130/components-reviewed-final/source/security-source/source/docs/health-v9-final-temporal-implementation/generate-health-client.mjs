// Generates only the isolated candidate's Health client. No source application,
// population tests, SQL, identity activation or migrations are involved.
import path from "node:path";
import { fileURLToPath } from "node:url";
const base=path.join(path.dirname(fileURLToPath(import.meta.url)),"b");
export default {
  healthTemporal: {
    input: {target:path.join(base,"lib/api-spec/health-temporal.yaml")},
    output: {
      target:path.join(base,"lib/api-client-react/src/generated/health-temporal.ts"),
      client:"react-query",mode:"split",baseUrl:"/api",clean:false,
      override:{
        query:{version:5,options:{retry:false}},fetch:{includeHttpResponseReturnType:false},
        mutator:{path:path.join(base,"lib/api-client-react/src/custom-fetch.ts"),name:"customFetch"},
      },
    },
  },
};
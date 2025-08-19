interface MyIpResponse {
    ip: string;
    country: string;
    cc: string;
}

async function getIp(): Promise<MyIpResponse> {
    const req = await fetch("https://api.myip.com");
    return req.json() as Promise<MyIpResponse>;
}

async function sendUpdateStrato(username: string, password: string, domain: string, ip: string): Promise<string> {
    const req = await fetch(`https://${username}:${password}@dyndns.strato.com/nic/update?hostname=${domain}&myip=${ip}`);
    return req.text();
}

async function sendUpdatePorkbun(apikey: string, secretapikey: string, domain: string, ip: string): Promise<string> {
    const domainParts = domain.split(".");
    const subdomain = domainParts.slice(0, -2).join(".");
    const domainName = domainParts.slice(-2).join(".");

    const req = await fetch(`https://api.porkbun.com/api/json/v3/dns/editByNameType/${domainName}/A/${subdomain}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            secretapikey,
            apikey,
            content: ip,
            ttl: 120
        }),
    });
    return req.text();
}

interface Config {
    strato: {
        username: string;
        password: string;
        domains: string[];
    };
    porkbun: {
        apikey: string;
        secretapikey: string;
        domains: string[];
    };
    interval: number;
}

const config = JSON.parse(Deno.readTextFileSync("config.json")) as Config;

const interval = config.interval * 1000;

let lastIp: MyIpResponse | undefined = undefined;
async function sendUpdateAll() {
    const ip = await getIp();
    console.log(`Got ip ${ip.ip} in ${ip.country}`);
    if (lastIp) {
        if (lastIp.ip = ip.ip) {
            console.log("No ip change.");
            console.log();
            return;
        }
    }
    lastIp = ip;

    for (const domain of config.porkbun.domains) {
        const { apikey, secretapikey } = config.porkbun;
        console.log(`Sending update for domain '${domain}'...`);
        const response = await sendUpdatePorkbun(apikey, secretapikey, domain, ip.ip);
        console.log(`Porkbun response '${response.trim()}'`);
    }

    for (const domain of config.strato.domains) {
        const { username, password } = config.strato;
        console.log(`Sending update for domain '${domain}'...`);
        const response = await sendUpdateStrato(username, password, domain, ip.ip);
        console.log(`Strato response '${response.trim()}'`);
    }

    console.log("Done.");
    console.log();
}

console.log("Starting dns updater!");

sendUpdateAll();
setInterval(async () => {
    try {
        await sendUpdateAll();
    } catch (e) {
        console.log(e);
    }
}, interval);


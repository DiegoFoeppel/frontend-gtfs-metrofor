import { useState } from "react";
import { Check, Copy, ExternalLink, Info } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { ABOUT } from "@/config/about";
import { isAvailableCity } from "@/config/cities";

const linkClass = "underline underline-offset-3 hover:text-foreground";

function ExternalLinkText({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target='_blank' rel='noopener noreferrer' className={linkClass}>
      {children}
    </a>
  );
}

function CopyPix({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className='flex items-center gap-2'>
      <code className='min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1.5 text-xs'>
        {value}
      </code>
      <Button
        variant='outline'
        size='sm'
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            /* sem permissão de área de transferência: o usuário copia o texto à mão */
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? "Copiado" : "Copiar"}
      </Button>
    </div>
  );
}

/** Botão discreto que abre a janela com aviso de projeto independente, fontes dos dados e apoio. */
export default function AboutDialog() {
  const [open, setOpen] = useState(false);
  const hasRecife = isAvailableCity("recife");

  return (
    <>
      <Button
        variant='ghost'
        size='sm'
        className='w-full text-muted-foreground'
        onClick={() => setOpen(true)}
      >
        <Info />
        Sobre e fontes
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='max-h-[85dvh] overflow-y-auto sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>Sobre e fontes</DialogTitle>
            <DialogDescription>
              Trens BR é um projeto independente, sem vínculo com o Metrofor, a CBTU nem com qualquer
              governo.
            </DialogDescription>
          </DialogHeader>

          <section className='space-y-1.5'>
            <h3 className='font-medium'>Aviso</h3>
            <p className='text-muted-foreground'>
              Horários e trajetos podem mudar sem aviso e as posições dos trens são
              estimadas pelos horários, não em tempo real. Em caso de dúvida, confira nos
              canais oficiais do{" "}
              <ExternalLinkText href='https://www.ce.gov.br/metrofor/'>Metrofor</ExternalLinkText>
              {hasRecife && (
                <>
                  {" "}ou da{" "}
                  <ExternalLinkText href='https://www.gov.br/cbtu/pt-br/servicos/cbtu-recife'>
                    CBTU Recife
                  </ExternalLinkText>
                </>
              )}
              .
            </p>
          </section>

          <section className='space-y-1.5'>
            <h3 className='font-medium'>Fontes dos dados</h3>
            <ul className='list-disc space-y-1.5 pl-4 text-muted-foreground'>
              <li>
                Horários, linhas e viagens no Ceará: feed GTFS publicado pelo Metrofor.
              </li>
              <li>
                Mapas e estações de Sobral e do Cariri: mapas do site do Metrofor.
              </li>
              <li>
                Estações e linhas de Fortaleza e região metropolitana: dados abertos da
                Prefeitura de Fortaleza, regidos pela Lei de Acesso à Informação (Lei nº
                12.527/2011). Fonte: Prefeitura Municipal de Fortaleza - Fortaleza em
                Mapas (Ipplan Fortaleza). Acesso via API de Dados Abertos.
              </li>
              {hasRecife && (
                <li>
                  Metrô e VLT do Recife: feed GTFS publicado pelo Grande Recife Consórcio de
                  Transporte (usamos só as linhas da CBTU, com nomes e cores ajustados).
                </li>
              )}
              <li>
                Cidades sem horários: linhas e estações do mapa de transporte de média e alta
                capacidade do{" "}
                <ExternalLinkText href='https://itdpbrasil.org/infografico-transporte-de-media-e-alta-capacidade/'>
                  ITDP Brasil
                </ExternalLinkText>{" "}
                (MobiliDADOS 2025), adaptado.
              </li>
              <li>
                Mapa base: OpenFreeMap © OpenMapTiles, dados do OpenStreetMap.
              </li>
            </ul>
          </section>

          {ABOUT.pixKey && (
            <section className='space-y-1.5'>
              <h3 className='font-medium'>Apoie o projeto</h3>
              <p className='text-muted-foreground'>
                O app é gratuito e sem anúncios. Se ele te ajudou, uma contribuição
                voluntária (Pix) ajuda a mantê-lo funcionando.
              </p>
              <CopyPix value={ABOUT.pixKey} />
            </section>
          )}

          <section className='space-y-1.5'>
            <h3 className='font-medium'>Código e contato</h3>
            <p className='text-muted-foreground'>
              Achou algum dado errado? Abra uma issue no GitHub
              {ABOUT.contact ? ` ou escreva para ${ABOUT.contact}` : ""}.{" "}
              <ExternalLinkText href={ABOUT.githubUrl}>
                Repositório no GitHub <ExternalLink className='inline size-3' />
              </ExternalLinkText>
            </p>
          </section>
        </DialogContent>
      </Dialog>
    </>
  );
}

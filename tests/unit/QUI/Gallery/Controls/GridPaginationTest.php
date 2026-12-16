<?php

declare(strict_types=1);

namespace QUITests\Gallery\Controls;

use DOMDocument;
use DOMXPath;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use QUI\Gallery\Controls\Grid;
use QUI\Gallery\Controls\GridAdvanced;
use QUI\Interfaces\Projects\Site;
use QUI\Projects\Media;
use QUI\Projects\Media\Folder;
use QUI\Projects\Media\Image;
use QUI\Projects\Project;

class GridPaginationTest extends TestCase
{
    /**
     * @return iterable<string, array{class-string<Grid|GridAdvanced>}>
     */
    public static function gridClasses(): iterable
    {
        yield 'grid' => [Grid::class];
        yield 'advanced grid' => [GridAdvanced::class];
    }

    /** @param class-string<Grid|GridAdvanced> $gridClass */
    #[DataProvider('gridClasses')]
    public function testPageAndPopupUseTheSameFolderOrder(string $gridClass): void
    {
        $images = [];
        foreach (['C', 'A', 'D', 'B'] as $name) {
            $Image = $this->createStub(Image::class);
            $Image->method('createResizeCache')->willReturn('/' . $name . '.jpg');
            $Image->method('getResizeSize')->willReturn(['width' => 500, 'height' => 500]);
            $images[] = $Image;
        }

        $Folder = $this->createMock(Folder::class);
        $Folder->method('getImages')->willReturnCallback(static function (array $options) use ($images): array|int {
            if (isset($options['count'])) {
                return count($images);
            }

            self::assertSame('mediaFolder', $options['order']);

            if (!isset($options['limit'])) {
                return $images;
            }

            [$offset, $limit] = explode(',', $options['limit']);
            return array_slice($images, (int)$offset, (int)$limit);
        });
        $Media = $this->createMock(Media::class);
        $Media->method('get')->willReturn($Folder);
        $Project = $this->createMock(Project::class);
        $Project->method('getMedia')->willReturn($Media);
        $Grid = new $gridClass([
            'Project' => $Project,
            'Site' => $this->createMock(Site::class),
            'folderId' => 1,
            'start' => 2,
            'max' => 2,
            'order' => 'mediaFolder',
            'usePagination' => true
        ]);

        $Document = new DOMDocument();
        $Document->loadHTML($Grid->getBody(), LIBXML_NOERROR);
        $XPath = new DOMXPath($Document);
        $urls = static function (string $query) use ($XPath): array {
            $result = [];
            foreach ($XPath->query($query) as $Node) {
                $result[] = $Node->nodeValue;
            }

            return $result;
        };

        self::assertSame(['/D.jpg', '/B.jpg'], $urls('//section//a/@href'));
        self::assertSame(['/C.jpg', '/A.jpg', '/D.jpg', '/B.jpg'], $urls('//template//*[@data-src]/@data-src'));
    }

    /**
     * @param class-string<Grid|GridAdvanced> $gridClass
     */
    #[DataProvider('gridClasses')]
    public function testPaginationHandlesZeroPageSize(string $gridClass): void
    {
        $Folder = $this->createMock(Folder::class);
        $Folder->method('getImages')->willReturnCallback(
            static fn(array $options): array|int => isset($options['count']) ? 0 : []
        );

        $Media = $this->createMock(Media::class);
        $Media->method('get')->willReturn($Folder);

        $Project = $this->createMock(Project::class);
        $Project->method('getMedia')->willReturn($Media);

        $Site = $this->createMock(Site::class);
        $Grid = new $gridClass([
            'Project' => $Project,
            'Site' => $Site,
            'folderId' => 1,
            'max' => 0,
            'usePagination' => true
        ]);

        self::assertIsString($Grid->getBody());
    }
}
